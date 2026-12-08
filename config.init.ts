import path from "path";
import fs from "fs";

export const initConfig = (appName: string) => {
    const configFile = path.join(
        __dirname,
        "src",
        "apps",
        appName,
        "config.json"
    );
    const privateConfigFile = path.join(
        __dirname,
        "src",
        "apps",
        appName,
        "config.private.json"
    );
    let jsonData = require(configFile);
    // Serialize skipBaseTests to JSON
    process.env.skipBaseTests = JSON.stringify(jsonData.skipBaseTests ?? {});
    process.env.mailcatcher = jsonData.mailcatcher;
    process.env.faker_locale = jsonData.faker_locale;
    process.env.currency_symbol = jsonData.currency_symbol;
    // Optional reCAPTCHA test token, used by the common context fixture (src/utils/functions/recaptcha.ts).
    if (jsonData.recaptcha_test_token) {
        process.env.recaptcha_test_token = jsonData.recaptcha_test_token;
    }
    let privateData = require(privateConfigFile);
    process.env.admin_username = privateData.admin_username;
    process.env.admin_password = privateData.admin_password;
    // Optional per-worker admin accounts (see @utils/functions/admin.getAdminForWorker)
    process.env.admin_users = JSON.stringify(privateData.admin_users ?? []);
    process.env.admin_path = privateData.admin_path;
    process.env.url = privateData.url || jsonData.url;

    // Set Pi-hole configuration if available
    if (privateData["pi-hole-api"] && privateData["pi-hole-service"]) {
        process.env.pi_hole_api = privateData["pi-hole-api"];
        process.env.pi_hole_service = privateData["pi-hole-service"];
    }
};
