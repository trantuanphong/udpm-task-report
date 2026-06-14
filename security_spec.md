# Security Specification for Hours Management App

## 1. Data Invariants
1. **User Identity Invariant**: A user's profile at `/users/{userId}` must match the logged-in Firebase Authentication UID (`request.auth.uid == userId`). Users cannot self-escalate their role from `lecturer` to `head`.
2. **School Domain Policy**: Users must log in via a verified account with standard school domains (`@fpt.edu.vn` or `@fe.edu.vn`).
3. **Data Isolation Invariant**: Lecturers can only read a work document if:
   - They are the creator/reporter (`request.auth.uid == resource.data.reporterId`) OR
   - They are listed as a participant (`request.auth.token.email in resource.data.memberEmails`).
   Otherwise, access is denied. Space Application Department Head (`role == 'head'`) can read all works.
4. **Work Edit Invariant**: A standard lecturer can only edit/update a work doc if they are the reporter and the status is currently `pending`. Once the status is `approved` or `rejected`, the state is **locked** and cannot be changed by the reporter (Terminal State Locking).
5. **Head Exclusivity**: Only the department head (`role == 'head'`) can approve, reject, modify hours of participants, or write approval notes for any work.

---

## 2. The "Dirty Dozen" Attacks (JSON Payloads trying to violate invariants)

1. **Self-Elevated Registration**: User `user1` registering themselves directly with `"role": "head"`.
2. **Identity Theft (Profile)**: User `user1` trying to create or edit `user2`'s profile at `/users/user2`.
3. **Role Escalation Update**: User `user1` (lecturer) trying to edit their own profile to set `"role": "head"`.
4. **Malicious Domain Declaration**: User with email `hacker@gmail.com` trying to register/declare work.
5. **Declaring Work as Someone Else**: User `user1` submitting a work with `reporterId` set to `user2`.
6. **Unauthorized Reading**: User `user1` attempting to load a work document belonging to `user2` with no connection to `user1`.
7. **Bypassing Lock State**: User `user1` trying to modify a work's details after the Department Head has marked it as `approved`.
8. **Lecturer Self-Approval**: User `user1` trying to change their declared work's status directly from `pending` to `approved`.
9. **Hours Tampering**: User `user1` trying to modify approved hours of collaborators without department head approval.
10. **Junk Character (Poison ID) Attack**: Submitting a work to Firestore with a 1MB string or invalid characters as the document ID (e.g. `works/$$$malicious$$$`).
11. **Injecting System Fields**: Lecturer trying to bypass headNote or set positive ratings/feedback under head's authorization.
12. **Orphaned Writes (Audit Trail)**: Creating a work history log under a task `workA` that user `user1` is not a member of.

---

## 3. Test Cases Configuration Checklist
All the above attempts will fail with `PERMISSION_DENIED` at the Firestore security level. The security rules in `firestore.rules` will enforce these boundary controls strictly.
