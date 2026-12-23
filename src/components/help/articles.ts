/** Help content shared by the in-app help panel (AppHelp board) and the public Help Centre (HelpCentre board). Short answers, plain words. */
export interface Article { t: string; topic: string; mins: number; body: string; forMechanic?: boolean }

export const TOPICS: { title: string; body: string; icon: string }[] = [
  { title: "Getting started", body: "Set up your garage in minutes", icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" },
  { title: "Job cards", body: "Take a car in and track the work", icon: "M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z" },
  { title: "Estimates", body: "Send and get approval on WhatsApp", icon: "M5 12l5 5 9-10" },
  { title: "Bills & GST", body: "Tax invoices, HSN, SAC and returns", icon: "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4" },
  { title: "UPI & dues", body: "Take payments, confirm UTR, remind", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" },
  { title: "Staff & PIN login", body: "Add people, roles and PINs", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3" },
  { title: "Reports", body: "Daily closing and monthly numbers", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { title: "Account & plan", body: "Plan, billing, export and delete", icon: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" },
];

export const ARTICLES: Article[] = [
  { t: "Make a job card in 30 seconds", topic: "Job cards", mins: 2, body: "Tap New job and type the number plate. A returning car fills the customer for you. Pick the problem or write it in the customer's words, choose a mechanic and tap Save and go to estimate." },
  { t: "Send an estimate on WhatsApp", topic: "Estimates", mins: 2, body: "Open the job, add the labour and parts lines, then tap Send estimate on WhatsApp. The customer gets a link and can approve from their phone. Waiting more than 2 hours turns the card amber on the board." },
  { t: "Make a GST bill with UPI QR", topic: "Bills & GST", mins: 3, body: "When the job is ready, tap Make the bill. The bill carries a UPI QR so the customer can pay on the spot. The money goes straight to your UPI ID. KEPLIX takes nothing." },
  { t: "Add dues and send a reminder", topic: "UPI & dues", mins: 2, body: "A bill that is not fully paid shows under Customer dues. Tap Remind and WhatsApp opens with a polite message. Nothing is sent until you press send." },
  { t: "How to set up staff PIN login", topic: "Staff & PIN login", mins: 2, body: "Go to Staff, tap Add staff, pick a role and send the invite on WhatsApp. The person sets a 6 digit PIN and signs in with their phone number. Only the owner can add staff or change roles." },
  { t: "Make your first job card", topic: "Getting started", mins: 2, body: "After sign up, add your garage name and UPI ID, then tap New job. The setup list on Today shows what is left to do." },
  { t: "Confirm a UPI payment with the UTR", topic: "UPI & dues", mins: 2, body: "When a customer types a UTR on the pay link it shows under Needs you now. Check the amount and UTR in your bank app, then tap Confirm payment. If it does not match, reject it with a reason." },
  { t: "Make a GST tax invoice", topic: "Bills & GST", mins: 3, body: "Choose your GST type in Settings, then the bill shows CGST and SGST by line, with HSN for parts and SAC for labour." },
  { t: "Export your data as Excel", topic: "Account & plan", mins: 1, body: "Open any report, then tap Export. You get a file you can open in Excel. Your data stays yours, also after a trial or plan ends." },
  { t: "Close the day and count the cash", topic: "Reports", mins: 2, body: "On Today tap Close today's hisab. Count the drawer, type the amount and save. Any difference is kept in the day book." },
  { t: "Update work status on your job", topic: "Job cards", mins: 1, body: "Open My jobs, pick the car and move it to the next step when your part of the work is done.", forMechanic: true },
  { t: "Add photos to a job", topic: "Job cards", mins: 2, body: "On the job tap Photos to record damage or finished work so the counter can show the customer.", forMechanic: true },
  { t: "Ask for a part", topic: "Job cards", mins: 1, body: "Add the part on your job. The counter sees the request on Today and can approve it and issue it from stock.", forMechanic: true },
];

export const VIDEOS: { t: string; len: string }[] = [
  { t: "Make your first job card", len: "1:30" }, { t: "Send an estimate and get approval", len: "2:10" }, { t: "Taking UPI payments", len: "1:45" }, { t: "Adding your staff", len: "1:20" },
];
