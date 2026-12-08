import { BrowserContext, Page } from "@playwright/test";

/**
 * reCAPTCHA test token for this run: RECAPTCHA_TEST_TOKEN env var, else the app's
 * config.json `recaptcha_test_token` (exported by config.init.ts). Empty = no stub.
 */
export const recaptchaTestToken = (): string =>
    process.env.RECAPTCHA_TEST_TOKEN || process.env.recaptcha_test_token || '';

/**
 * Stores keep reCAPTCHA v3 on in every environment (env parity), and Google scores
 * headless browsers as bots. This replaces Google's api.js with a stub grecaptcha that
 * returns the environment's test token, which the store's RecaptchaTestMode module
 * accepts server-side. The real flow still runs: token script, token posted with the
 * form, server-side validation.
 *
 * A route registered later (page-level, or by a spec) overrides this one.
 */
export const stubRecaptcha = async (target: BrowserContext | Page, token: string): Promise<void> => {
    const tokenJs = JSON.stringify(token);
    await target.route(/google\.com\/recaptcha\/api\.js/, route => {
        // Hyvä forms: grecaptcha.execute(siteKey, {action}) -> Promise<token>.
        // Luma / KO checkout: api.js?onload=<fn>&render=explicit, grecaptcha.render(el, {callback})
        // then grecaptcha.execute(widgetId) -> callback(token).
        const onload = new URL(route.request().url()).searchParams.get('onload') || '';
        route.fulfill({
            contentType: 'text/javascript',
            body: `(function(){var T=${tokenJs},w=[];window.grecaptcha={`
                + `ready:function(f){f();},`
                + `render:function(el,p){w.push(p||{});return w.length-1;},`
                + `execute:function(id,opts){if(typeof id==='number'&&w[id]&&w[id].callback){setTimeout(function(){w[id].callback(T);},50);}return Promise.resolve(T);},`
                + `getResponse:function(){return T;},reset:function(){}};`
                + (onload ? `if(typeof window[${JSON.stringify(onload)}]==='function'){window[${JSON.stringify(onload)}]();}` : '')
                + `})();`,
        });
    });
};
