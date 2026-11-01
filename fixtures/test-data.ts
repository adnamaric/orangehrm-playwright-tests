/**
 * Centralizovani testni podaci - koristi se u svim test skriptama
 * kako bi se izbjeglo dupliciranje "hardkodiranih" vrijednosti.
 */
/** Datumi odsustva: od danasnjeg dana pa narednih 5 dana. */
function leaveDates() {
  const from = new Date();
  const to = new Date();
  to.setDate(to.getDate() + 5);
  return { fromDate: from, toDate: to };
}
 
export const testData = {
  admin: {
    username: 'Admin',
    password: 'admin123',
  },
  invalidLogin: {
    username: 'Admin',
    password: 'wrongpassword123',
  },
  newEmployee: {
    firstName: 'Test',
    lastName: 'Zaposlenik',
     // Jedinstven ID pri svakom pokretanju (izbjegava "Employee Id already exists")
    employeeId: `EMP${Date.now() % 100000}`,
  },
  searchTerm: 'John',
  leaveRequest: {
    type: 'CAN - Bereavement',
    ...leaveDates(),
    comment: 'Godišnji odmor',
  },
};
 