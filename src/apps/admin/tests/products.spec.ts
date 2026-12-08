import {describe, test, expect} from "@admin/fixtures";
import * as locators from "@admin/locators/products.locator";
import { shouldSkipTest } from "@utils/functions/test-skip";

describe("Admin - Products", () => {

    test.beforeEach(async ({adminPage, adminProductsPage}, testInfo) => {
        test.skip(process.env.APP_NAME === 'hyva' || process.env.TEST_BASE === 'hyva',
            'Admin tests require admin access - skipped for hyva environment');

        // Use the helper function to determine if the test should be skipped
        const shouldSkip = shouldSkipTest(testInfo);

        test.skip(shouldSkip, testInfo.title + " test skipped for this environment: " + process.env.APP_NAME);
        await adminPage.navigateTo();
        await adminPage.login();
        await adminProductsPage.navigateTo();
    });

    test.afterEach(async ({adminPage}, testInfo) => {
        await adminPage.logout();
    });

    test("has products listed in grid", async ({adminProductsPage}, testInfo) => {
        const gridRows = adminProductsPage.page.locator(locators.adminProductGridRows);
        expect(await gridRows.count()).toBeGreaterThan(0);
    });

    test("can make edit to product and save correctly (admin save errors checking)", async ({adminProductsPage}, testInfo) => {
        test.setTimeout(600000);

        // Dismiss any admin confirmation modal that may appear after save (e.g. URL key warnings)
        const dismissModal = async () => {
            const modal = adminProductsPage.page.locator('.modal-popup.confirm._show');
            if (await modal.isVisible({ timeout: 3000 }).catch(() => false)) {
                await modal.locator('button.action-accept, button.action-primary').first().click();
                await adminProductsPage.page.waitForTimeout(500);
            }
        };

        const gridRows = adminProductsPage.page.locator(locators.adminProductGridRows);
        const firstRow = await adminProductsPage.page.locator(locators.adminProductGridRows + ' >> tbody >> tr.data-row').first();
        // Open the edit page via the row's Edit link: a row click can be bound to inline edit
        // (fieldAction -> startEdit) instead of navigation.
        await firstRow.locator('a[href*="/catalog/product/edit/"]').first().click();
        await adminProductsPage.page.waitForLoadState("networkidle")
        await adminProductsPage.page.waitForLoadState("domcontentloaded")
        const priceField = adminProductsPage.page.locator(locators.productPriceField).first();
        const originalPrice = await priceField.inputValue();
        expect(originalPrice).not.toBeNull();
        const saveButton = adminProductsPage.page.locator('[data-ui-id="save-button"]');
        // Save submits the form and reloads the edit page. Wait for that reload, or the
        // next read sees the typed value (or the previous save's page) instead of the saved one.
        const saveProduct = async () => {
            const reloaded = adminProductsPage.page.waitForEvent('load');
            await saveButton.click();
            await dismissModal();
            await reloaded;
            await priceField.waitFor();
        };
        await priceField.fill("99.99");
        await saveProduct();
        const newPrice = await priceField.inputValue();
        expect(newPrice).toBe("99.99");
        await priceField.fill(originalPrice);
        await saveProduct();
        const restoredPrice = await priceField.inputValue();
        expect(restoredPrice).toBe(originalPrice);



    });
});
