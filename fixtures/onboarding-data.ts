/**
 * Dijeljeni podaci za onboarding scenarij (TC-013/TC-014).
 * uniqueId se generiše jednom pri učitavanju modula i koristi
 * za kreiranje zaposlenika, korisničkog naloga i timesheeta.
 *
 * TC-013 i TC-014 objedinjeni su u jednom Playwright testu,
 * pa se svi koraci izvršavaju redom i koriste iste podatke.
 * Jedinstvenost ID-ja odnosi se na jedno izvršavanje testa;
 * pri paralelnim ili ponovljenim izvršavanjima može doći do
 * kolizije, iako je to malo vjerovatno.
 */

export const uniqueId = Date.now() % 100000; // 5-6 cifara, uvijek jedinstven
export const newEmployeeFirstName = 'Adna';
export const newEmployeeLastName = 'Marić';
export const newUsername = `adna.maric.${uniqueId}`;
export const newPassword = 'Test@12345678!';
export const welcomeMessage = `Dobrodošli u tim, @${newEmployeeFirstName} ${newEmployeeLastName}! 🎉 Drago nam je što si dio tima!`;
export const commentText = `@${newUsername} Hvala svima, jedva čekam da počnemo! 😊`;
