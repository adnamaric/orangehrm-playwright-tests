/**
 * Dijeljeni podaci između TC-013 i TC-014.
 * uniqueId se generiše JEDNOM pri učitavanju modula i dijeli se
 * između onboarding.spec.ts i timesheet.spec.ts.
 *
 * NAPOMENA: Ovo znači da TC-013 mora biti izvršen PRIJE TC-014
 * (jer TC-014 koristi zaposlenika kreiranog u TC-013).
 * Playwright ih izvršava abecednim redom fajlova pa je
 * onboarding.spec.ts uvijek prije timesheet.spec.ts — što je ispravno.
 */
export const uniqueId = Date.now() % 100000; // 5-6 cifara, uvijek jedinstven
export const newEmployeeFirstName = 'Adna';
export const newEmployeeLastName = 'Marić';
export const newUsername = `adna.maric.${uniqueId}`;
export const newPassword = 'Test@12345678!';
export const welcomeMessage = `Dobrodošli u tim, @${newEmployeeFirstName} ${newEmployeeLastName}! 🎉 Drago nam je što si dio tima!`;
export const commentText = `@${newUsername} Hvala svima, jedva čekam da počnemo! 😊`;
