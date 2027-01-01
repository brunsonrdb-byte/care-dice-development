(async () => {
  const results = document.getElementById('results');
  const summary = document.getElementById('summary');
  let passed = 0;
  let failed = 0;

  function report(name, error) {
    const item = document.createElement('li');
    item.textContent = `${error ? 'FAIL' : 'PASS'} — ${name}${error ? `: ${error}` : ''}`;
    results.appendChild(item);
    if (error) failed++; else passed++;
  }

  const app = await (await fetch('../od91.html')).text();
  const base = new URL('../', location.href).href;
  const scenarios = ['new', 'existing', 'pending', 'restore', 'signup', 'failure', 'conflict'];

  for (const scenario of scenarios) {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.sandbox = 'allow-scripts';
    const setup = `
      const fixture = ${JSON.stringify(scenario)};
      const values = {};
      const storage = {
        getItem(key) { return Object.hasOwn(values, key) ? values[key] : null; },
        setItem(key, value) { values[key] = String(value); },
        removeItem(key) { delete values[key]; }
      };
      Object.defineProperty(window, 'localStorage', { value: storage });
      Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => ({}) } });
      if (fixture === 'existing') values.session = JSON.stringify({user:{id:'existing',is_anonymous:false}});
      if (fixture === 'conflict' || fixture === 'signup') values.orbital_dice_robot_save_v3 = JSON.stringify({
        bot:{callsign:'XYZ',callsignLocked:true,templateId:'r01'},
        clock:{configured:true}
      });
      const originalSave = values.orbital_dice_robot_save_v3;
      let created = 0;
      window.turnstile = {
        render(element, options) {
          window.captchaOptions = options;
          if (fixture !== 'pending') setTimeout(() => options.callback('fixture-token'), 0);
          return 'widget';
        },
        remove() {},
        reset() {}
      };
      window.supabase = { createClient() { return {
        auth: {
          onAuthStateChange() {},
          async getSession() { return {data:{session:JSON.parse(values.session || 'null')},error:null}; },
          async signInAnonymously(credentials) {
            if (credentials?.options?.captchaToken !== 'fixture-token') throw new Error('CAPTCHA token missing');
            if (fixture === 'failure') return {data:{},error:new Error('Network unavailable')};
            created++;
            const session = {user:{id:'guest',is_anonymous:true}};
            values.session = JSON.stringify(session);
            return {data:{session},error:null};
          },
          async signUp(credentials) {
            if (credentials?.options?.captchaToken !== 'fixture-token') throw new Error('CAPTCHA token missing');
            const session = {user:{id:'fresh',is_anonymous:false}};
            values.session = JSON.stringify(session);
            return {data:{session},error:null};
          },
          async signInWithPassword(credentials) {
            if (credentials?.options?.captchaToken !== 'fixture-token') throw new Error('CAPTCHA token missing');
            const session = {user:{id:'restored',is_anonymous:false}};
            values.session = JSON.stringify(session);
            return {data:{session},error:null};
          }
        },
        async rpc(name, args) {
          if (fixture === 'conflict') return {data:null,error:new Error('Handle unavailable')};
          return {data:args.p_handle,error:null};
        }
      }; }};
    `;
    const check = `
      (async () => {
        try {
          const end = Date.now() + 5000;
          while (view === 'guest' && (guestStage === 'loading' || (guestStage === 'challenge' && (!window.captchaOptions || (fixture !== 'pending' && !guestToken)))) && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 20));
          if (view === 'guest' && guestStage === 'loading') throw new Error('Startup timed out');
          if (fixture !== 'existing') {
            if (guestStage !== 'challenge' || !window.captchaOptions) throw new Error('Verification did not start');
            const type = (id, value) => {
              const input = document.getElementById(id);
              input.value = value;
              input.dispatchEvent(new Event('input'));
            };
            if (fixture === 'pending') {
              if (created !== 0 || !document.getElementById('guestContinueBtn').disabled || !document.getElementById('authEmailSubmit').disabled) throw new Error('Guest was allowed without verification');
              window.captchaOptions.callback('fixture-token');
            }
            if (fixture === 'restore' || fixture === 'signup') {
              if (fixture === 'restore') document.getElementById('authLoginTab').click();
              type('authEmailInp', 'test@example.invalid');
              type('authPasswordInp', 'test-password');
              type('authConfirmInp', 'test-password');
              document.getElementById('authEmailSubmit').click();
            } else {
              document.getElementById('guestContinueBtn').click();
            }
            while (view === 'guest' && guestStage !== 'error' && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 20));
          }
          if (fixture === 'new') {
            if (view !== 'picker' || created !== 1) throw new Error('New guest did not reach picker');
            await bootGuest();
            if (view !== 'picker' || created !== 1) throw new Error('Existing guest was not reused');
            document.querySelector('[data-pick]').click();
            await confirmCallsign();
            if (view !== 'clock' || !state.bot?.callsignLocked) throw new Error('Guest could not create a creature');
            await bootGuest();
            if (view !== 'clock' || created !== 1) throw new Error('Guest creature did not resume');
          } else if (fixture === 'existing') {
            if (view !== 'picker' || created !== 0) throw new Error('Existing account was replaced');
          } else if (fixture === 'pending') {
            if (view !== 'picker' || created !== 1) throw new Error('Verified guest did not start');
          } else if (fixture === 'restore') {
            if (view !== 'picker' || created !== 0 || JSON.parse(values.session).user.id !== 'restored') throw new Error('Existing account was not restored');
          } else if (fixture === 'signup') {
            if (view !== 'picker' || created !== 0 || state.bot) throw new Error('New account did not start at creature selection');
            if (values.orbital_dice_robot_save_v3 !== originalSave) throw new Error('Earlier save was taken over');
          } else if (fixture === 'failure') {
            if (view !== 'guest' || !document.getElementById('screen').textContent.includes('Network unavailable')) throw new Error('Failure not shown');
          } else {
            const text = document.getElementById('screen').textContent;
            if (view !== 'guest' || !text.includes('Handle unavailable') || !text.includes('Log in')) throw new Error('Conflict recovery not shown');
            if (values.orbital_dice_robot_save_v3 !== originalSave) throw new Error('Existing save was modified');
          }
          parent.postMessage({scenario:fixture}, '*');
        } catch (error) {
          parent.postMessage({scenario:fixture,error:error.message}, '*');
        }
      })();
    `;
    const html = app
      .replace('<head>', `<head><base href="${base}">`)
      .replace('<script src="config.js"></script>', `<script>${setup}<\/script><script src="config.js"><\/script>`)
      .replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js"></script>', '')
      .replace('</body>', `<script>${check}<\/script></body>`);
    const result = await new Promise(resolve => {
      const timeout = setTimeout(() => {
        window.removeEventListener('message', onMessage);
        resolve('Test timed out');
      }, 7000);
      function onMessage(event) {
        if (event.source !== frame.contentWindow || event.data?.scenario !== scenario) return;
        clearTimeout(timeout);
        window.removeEventListener('message', onMessage);
        resolve(event.data.error);
      }
      window.addEventListener('message', onMessage);
      frame.srcdoc = html;
      document.body.appendChild(frame);
    });
    frame.remove();
    report(scenario, result);
  }

  summary.textContent = `${passed} passed, ${failed} failed`;
})().catch(error => {
  document.getElementById('summary').textContent = `Test setup failed: ${error.message}`;
});
