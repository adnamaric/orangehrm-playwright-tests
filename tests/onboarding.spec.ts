import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { PimPage } from '../pages/PimPage';
import { BuzzPage } from '../pages/BuzzPage';
import { TimesheetPage } from '../pages/TimesheetPage';
import { testData } from '../fixtures/test-data';
import {
  uniqueId,
  newEmployeeFirstName,
  newEmployeeLastName,
  newUsername,
  newPassword,
} from '../fixtures/onboarding-data';

const postText = `@${newUsername} Dobrodošli u tim! 🎉 Vaš timesheet je već kreiran, a projekat Apache koji vam je dodijeljen možete vidjeti u Time modulu.`;
const thanksText = 'Hvala na dobrodošlici! Drago mi je što sam dio tima. 🙏';

test('TC-013/TC-014 Onboarding: admin kreira zaposlenika, timesheet i objavu, zaposlenik se zahvaljuje', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const pimPage = new PimPage(page);
  const timesheetPage = new TimesheetPage(page);
  const buzzPage = new BuzzPage(page);

  // ── ADMIN (jedini admin login) ──
  await loginPage.goto('/web/index.php/auth/login');
  await loginPage.login(testData.admin.username, testData.admin.password);
  await loginPage.expectLoginSuccess();

  // 1) Kreira zaposlenika sa login nalogom
  await pimPage.openPimModule();
  await pimPage.addEmployeeWithLogin(
    newEmployeeFirstName,
    newEmployeeLastName,
    newUsername,
    newPassword,
    String(uniqueId)
  );

  // 2) Dodjeljuje projekat u Timesheetu
  await timesheetPage.openTimeModule();
  await timesheetPage.viewEmployeeTimesheet(newEmployeeFirstName, newEmployeeLastName, String(uniqueId));
  await timesheetPage.clickEdit();
  await timesheetPage.selectProject('Apache');
  await timesheetPage.selectActivity('Implementation');
  await timesheetPage.enterHours(['08:00', '08:00', '08:00', '08:00', '08:00', '00:00', '00:00']);
  await timesheetPage.save();
  await timesheetPage.expectTimesheetSaved();

  // 3) Admin objavljuje dobrodošlicu + info o projektu
  await buzzPage.openBuzz();
  await buzzPage.publishPost(postText);

  // 4) Tek sada logout
  await loginPage.logout();
  await loginPage.expectLoggedOut();

  // ── ZAPOSLENIK ──
  await loginPage.goto('/web/index.php/auth/login');
  await loginPage.login(newUsername, newPassword);
  await loginPage.expectLoginSuccess();

  // 5) Vidi objavu, lajka je i zahvaljuje se
  await buzzPage.openBuzz();
  await buzzPage.expectPostVisible(postText);
  await buzzPage.likePost(postText);
  await buzzPage.addComment(postText, thanksText);
  await buzzPage.expectCommentVisible(postText, thanksText);

  // 6) Vidi projekat u Timesheetu
  await timesheetPage.openTimeModule();
  // await timesheetPage.expectProjectVisible('Apache');
});