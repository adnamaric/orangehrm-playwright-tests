/**
 * Centralizovani testni podaci - koristi se u svim test skriptama
 * kako bi se izbjeglo dupliciranje "hardkodiranih" vrijednosti.
 */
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
    employeeId: 'EMP-999',
  },
  searchTerm: 'John',
  leaveRequest: {
    type: 'Annual Leave',
    fromDate: '2025-07-01',
    toDate: '2025-07-05',
    comment: 'Godišnji odmor',
  },
};
