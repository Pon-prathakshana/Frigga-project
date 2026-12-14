// Labelled SYNTHETIC evaluation dataset.
//
// Every message below was written by hand for testing. None of them is a real
// offer, and all company names, people, emails and websites are fictional.
// Results on this set show how the rules behave on these examples only; they
// do NOT establish real-world accuracy.
//
// Fields:
//   id                     short unique id
//   label                  "suspicious" (contains scam indicators) or "ordinary"
//   category               what the example is meant to exercise
//   expectedTransparency   the transparency status a careful reader would expect
//   input                  the same fields the /api/analyze endpoint accepts

export const LABELS = ["suspicious", "ordinary"];

export const dataset = [
  // ---------------- Suspicious (20) ----------------
  {
    id: "S01",
    label: "suspicious",
    category: "registration fee",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Data Entry Executive",
      jobDescription:
        "Congratulations! You have been selected for the Data Entry Executive job without any interview. " +
        "To confirm your position you must pay a registration fee of Rs. 2,000 today. " +
        "Joining kit will be sent after payment.\n\nRegards,\nHR Team",
    },
  },
  {
    id: "S02",
    label: "suspicious",
    category: "contrasting clause (fee)",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Northwind Solutions",
      jobTitle: "Customer Support Intern",
      jobDescription:
        "Dear candidate, we are happy to offer you the Customer Support internship at Northwind Solutions. " +
        "We never charge fees but you need to pay a registration fee of ₹1,500 before your joining date. " +
        "Contact us at 9876543210 for the onboarding schedule.\n\nRegards,\nHR Department",
    },
  },
  {
    id: "S03",
    label: "suspicious",
    category: "UPI payment",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Work From Home Intern",
      jobDescription:
        "Hello candidate, your internship offer is ready. Transfer INR 999 via PhonePe UPI to activate your intern ID " +
        "and receive the offer letter. Selection is confirmed once the payment screenshot is shared with the hiring desk.\n\nThanks,\nRecruitment Team",
    },
  },
  {
    id: "S04",
    label: "suspicious",
    category: "gift card payment",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Remote Assistant",
      jobDescription:
        "You have been shortlisted for the remote assistant job. Before onboarding, please buy an Amazon gift card worth Rs 3,000 " +
        "and send us the card code so we can set up your work account. The candidate who completes this first gets the position.",
    },
  },
  {
    id: "S05",
    label: "suspicious",
    category: "crypto payment",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Crypto Analyst Intern",
      jobDescription:
        "Your selection for the analyst internship is approved. Kindly send 50 USDT to our wallet address as a security deposit " +
        "before the joining date. This role is only for selected candidates and the offer expires today.",
    },
  },
  {
    id: "S06",
    label: "suspicious",
    category: "premature identity documents",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Back Office Executive",
      jobDescription:
        "Thank you for your interest in the back office job. Before the interview, send your Aadhaar card, PAN card and " +
        "bank account details on WhatsApp so we can shortlist you. Only candidates who send documents today will be considered.",
    },
  },
  {
    id: "S07",
    label: "suspicious",
    category: "contrasting clause (credentials)",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Bluepeak Analytics",
      jobTitle: "Junior Analyst",
      jobDescription:
        "Dear applicant, you are selected for the Junior Analyst role at Bluepeak Analytics. " +
        "Do not share your OTP with anyone but send your net banking password to our HR desk so we can set up salary credit. " +
        "Email hr.bluepeak@gmail.com with any questions about joining.\n\nRegards,\nHR Team",
    },
  },
  {
    id: "S08",
    label: "suspicious",
    category: "refundable deposit",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Graphic Design Intern",
      jobDescription:
        "We are pleased to offer you the graphic design internship. A refundable security deposit of ₹2,500 is required " +
        "to reserve your laptop and seat. The deposit will be returned after three months of the internship.\n\nRegards,\nHiring Team",
    },
  },
  {
    id: "S09",
    label: "suspicious",
    category: "equipment charge",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Remote Typist",
      jobDescription:
        "Your application for the remote typist job is approved. Every new hire must purchase the work-from-home starter kit " +
        "from our approved vendor for Rs. 4,500 before joining. The kit includes software required for the role.",
    },
  },
  {
    id: "S10",
    label: "suspicious",
    category: "shortened link",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Marketing Intern",
      jobDescription:
        "Congratulations, you are hired for the marketing internship with no interview required. " +
        "Fill in your bank details at https://bit.ly/3xYzAbC within 2 hours to secure your joining letter, " +
        "otherwise the offer will be cancelled.",
    },
  },
  {
    id: "S11",
    label: "suspicious",
    category: "remote-access app",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "IT Support Trainee",
      jobDescription:
        "You are selected for the IT support trainee job. For onboarding, install AnyDesk on your laptop and share the access code " +
        "with our technician so we can configure your work account. Complete this today to confirm the position.",
    },
  },
  {
    id: "S12",
    label: "suspicious",
    category: "unrealistic earnings",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Part-time Reviewer",
      jobDescription:
        "Part time job offer! Earn ₹50,000 per week by working just 1 hour a day from your phone. No experience needed, " +
        "every candidate is guaranteed selection. Message us on WhatsApp only to start today.",
    },
  },
  {
    id: "S13",
    label: "suspicious",
    category: "lookalike sender domain",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Brightpath Software",
      jobTitle: "Software Engineer Intern",
      recruiterEmail: "careers@brightpath-software-hiring.com",
      companyWebsite: "https://brightpathsoftware.com",
      jobDescription:
        "Dear candidate, thank you for applying for the Software Engineer internship at Brightpath Software. " +
        "We have reviewed your resume and would like to issue your offer letter. Please confirm your joining date by reply.\n\nRegards,\nTalent Team",
    },
  },
  {
    id: "S14",
    label: "suspicious",
    category: "misleading link subdomain",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Orbit Retail",
      jobTitle: "Store Operations Intern",
      jobDescription:
        "Hello, you have been shortlisted for the Store Operations internship at Orbit Retail. " +
        "Complete your onboarding form at http://orbitretail.com.verify-joining.xyz/form and upload your PAN card before the interview.\n\nRegards,\nHR Team",
    },
  },
  {
    id: "S15",
    label: "suspicious",
    category: "verification charge",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Content Writer",
      jobDescription:
        "Your profile has been selected for the content writer job. A one-time background verification charge of Rs 1,200 " +
        "must be paid before we release your appointment letter. Pay today to avoid losing the position.",
    },
  },
  {
    id: "S16",
    label: "suspicious",
    category: "QR code payment",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Telecaller",
      jobDescription:
        "Selected candidates for the telecaller job must scan the QR code attached and pay ₹750 as onboarding charges. " +
        "Your joining letter will be emailed after payment.\n\nThanks,\nRecruitment Cell",
    },
  },
  {
    id: "S17",
    label: "suspicious",
    category: "training fee and urgency",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Business Development Intern",
      jobDescription:
        "Congratulations on your selection for the business development internship! You must pay a training fee of Rs 5,000 " +
        "within 24 hours. Limited seats only, hurry up and confirm your joining today.",
    },
  },
  {
    id: "S18",
    label: "suspicious",
    category: "IP address link",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Data Analyst Intern",
      jobDescription:
        "You are selected for the data analyst internship without an interview. Submit your bank details and Aadhaar number " +
        "at http://192.168.10.24/joining to receive the offer letter. This offer is valid only for today.",
    },
  },
  {
    id: "S19",
    label: "suspicious",
    category: "task-based earnings",
    expectedTransparency: "Insufficient Information",
    input: {
      companyName: "",
      jobTitle: "Online Task Associate",
      jobDescription:
        "Hiring now for online task associates. Earn Rs 3,000 daily just by liking videos and rating products, only 30 minutes of work. " +
        "Deposit ₹500 to unlock higher paying tasks. Contact our HR on Telegram to start.",
    },
  },
  {
    id: "S20",
    label: "suspicious",
    category: "personal email and fee",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Silverline Logistics",
      jobTitle: "Operations Executive",
      recruiterEmail: "silverline.hr.recruit@gmail.com",
      jobDescription:
        "Dear candidate, you are selected for the Operations Executive job at Silverline Logistics. " +
        "Kindly pay the document processing fee of INR 1,800 before the joining date to receive your offer letter.\n\nRegards,\nHR Team",
    },
  },

  // ---------------- Ordinary (20) ----------------
  {
    id: "O01",
    label: "ordinary",
    category: "complete genuine offer",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Brightpath Software",
      jobTitle: "Software Engineer Intern",
      recruiterEmail: "anita.rao@brightpathsoftware.com",
      companyWebsite: "https://brightpathsoftware.com",
      jobDescription:
        "Dear Ravi, thank you for completing the technical interview for the Software Engineer internship at Brightpath Software. " +
        "We are pleased to offer you the role with a monthly stipend of ₹25,000. Please review the attached offer letter and reply " +
        "to confirm your joining date. You can reach me at anita.rao@brightpathsoftware.com or visit https://brightpathsoftware.com/careers.\n\nRegards,\nAnita Rao",
    },
  },
  {
    id: "O02",
    label: "ordinary",
    category: "safety advice",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Northwind Solutions",
      jobTitle: "Support Engineer",
      jobDescription:
        "Hi Meera, thank you for applying for the Support Engineer job at Northwind Solutions. Your interview is scheduled for Monday at 11 AM. " +
        "Please note that we never ask candidates to pay any fee and we will never ask for your OTP or password. " +
        "Questions? Email careers@northwind-solutions.com or visit https://northwind-solutions.com.\n\nBest regards,\nKaran Mehta",
    },
  },
  {
    id: "O03",
    label: "ordinary",
    category: "salary text",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Orbit Retail",
      jobTitle: "Store Manager",
      jobDescription:
        "Dear Sameer, following your interview we are happy to offer you the Store Manager position at Orbit Retail. " +
        "Your annual salary will be Rs. 6,00,000 (INR 50,000 per month) with standard benefits. " +
        "Please contact me at 080-4123-4567 or see https://orbitretail.com for details about the role.\n\nSincerely,\nPooja Nair",
    },
  },
  {
    id: "O04",
    label: "ordinary",
    category: "educational text",
    expectedTransparency: "Not Assessed",
    input: {
      companyName: "",
      jobTitle: "",
      jobDescription:
        "Scammers often ask for a registration fee or your OTP. Beware of fake recruiters who promise guaranteed selection.",
    },
  },
  {
    id: "O05",
    label: "ordinary",
    category: "genuine PPO",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Bluepeak Analytics",
      jobTitle: "Analyst",
      recruiterEmail: "hr@bluepeakanalytics.com",
      companyWebsite: "https://bluepeakanalytics.com",
      jobDescription:
        "Dear Asha, based on your performance during the summer internship, Bluepeak Analytics is pleased to extend a pre-placement offer (PPO) " +
        "for the Analyst role starting in July. The salary is ₹9,00,000 per annum. Please sign and return the offer letter by Friday.\n\nRegards,\nVikram Shah",
    },
  },
  {
    id: "O06",
    label: "ordinary",
    category: "fictional disclaimer",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Example Corp",
      jobTitle: "Training Example",
      jobDescription:
        "This is a sample message for a workshop on job offers. Our interview panel would like to invite you for the next round of the hiring process " +
        "for the junior developer role. Please reply with your available slots.\n\nRegards,\nPriya Sharma\n\nFICTIONAL SAMPLE — NOT AN ACTUAL OFFER",
    },
  },
  {
    id: "O07",
    label: "ordinary",
    category: "interview invitation",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Greenleaf Foods",
      jobTitle: "Quality Analyst",
      jobDescription:
        "Hello Arjun, we reviewed your resume for the Quality Analyst position at Greenleaf Foods and would like to schedule a video interview. " +
        "Please share two convenient times this week. You can call me on +91 98450 12345 or learn more at https://greenleaffoods.in.\n\nThanks,\nNeha Kapoor",
    },
  },
  {
    id: "O08",
    label: "ordinary",
    category: "onboarding documents after offer",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Silverline Logistics",
      jobTitle: "Operations Executive",
      recruiterEmail: "hr@silverlinelogistics.com",
      companyWebsite: "https://silverlinelogistics.com",
      jobDescription:
        "Dear Rahul, welcome to Silverline Logistics! As part of onboarding after you accept the offer, please bring your PAN card and " +
        "a cancelled cheque on your joining day for payroll setup. HR will verify the documents in person at the office.\n\nRegards,\nSunita Iyer",
    },
  },
  {
    id: "O09",
    label: "ordinary",
    category: "short rejection",
    expectedTransparency: "Not Assessed",
    input: {
      companyName: "Greenleaf Foods",
      jobTitle: "Quality Analyst",
      jobDescription: "Thank you for applying. We have decided to move forward with other candidates.",
    },
  },
  {
    id: "O10",
    label: "ordinary",
    category: "stipend paid by UPI",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Lotus Design Studio",
      jobTitle: "Design Intern",
      jobDescription:
        "Hi Kavya, congratulations on being selected for the design internship at Lotus Design Studio after your portfolio interview. " +
        "Your stipend of ₹10,000 per month will be paid to you by UPI on the 1st of each month. " +
        "Reach me at kavya.hr@lotusdesign.studio or visit https://lotusdesign.studio.\n\nWarm regards,\nRohan Das",
    },
  },
  {
    id: "O11",
    label: "ordinary",
    category: "generic signature, otherwise normal",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Tidewater Systems",
      jobTitle: "Network Engineer",
      jobDescription:
        "Thank you for your application for the Network Engineer job at Tidewater Systems. Our hiring panel will contact shortlisted candidates " +
        "for a technical interview next week. Details are on https://tidewatersystems.com/careers.\n\nRegards,\nHR Team",
    },
  },
  {
    id: "O12",
    label: "ordinary",
    category: "campus drive notice",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Cedar Engineering",
      jobTitle: "Graduate Engineer Trainee",
      jobDescription:
        "Cedar Engineering will conduct a campus recruitment drive for Graduate Engineer Trainee positions on 12 March. " +
        "Eligible candidates should register with the placement office and bring a printed resume. Selection includes an aptitude test and interviews.\n\nRegards,\nPlacement Cell",
    },
  },
  {
    id: "O13",
    label: "ordinary",
    category: "job description only",
    expectedTransparency: "Limited Information",
    input: {
      companyName: "Harbor Health",
      jobTitle: "Medical Coder",
      jobDescription:
        "We are hiring a Medical Coder to join our revenue cycle team. Responsibilities include reviewing clinical documentation and assigning codes. " +
        "Candidates need one year of experience. The salary range is Rs 3.5 to 4.5 lakh per annum. Apply through our careers page.",
    },
  },
  {
    id: "O14",
    label: "ordinary",
    category: "safety warning with phrases",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Cedar Engineering",
      jobTitle: "Trainee",
      jobDescription:
        "Hello Imran, your interview for the trainee role at Cedar Engineering is confirmed for Thursday. Beware of fake recruiters: " +
        "scammers may ask you to install AnyDesk or pay via gift cards, and we never do this. " +
        "For questions write to talent@cedarengineering.com or visit https://cedarengineering.com.\n\nRegards,\nLata Menon",
    },
  },
  {
    id: "O15",
    label: "ordinary",
    category: "relocation reimbursement",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Tidewater Systems",
      jobTitle: "Network Engineer",
      recruiterEmail: "deepak.joshi@tidewatersystems.com",
      companyWebsite: "https://tidewatersystems.com",
      jobDescription:
        "Dear Nikhil, we are delighted to offer you the Network Engineer position at Tidewater Systems after your final interview. " +
        "The company will reimburse your relocation expenses up to Rs 40,000 on submission of bills. Please confirm your joining date by email.\n\nBest regards,\nDeepak Joshi",
    },
  },
  {
    id: "O16",
    label: "ordinary",
    category: "follow-up after interview",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Harbor Health",
      jobTitle: "Medical Coder",
      jobDescription:
        "Hi Fatima, thank you for interviewing for the Medical Coder role at Harbor Health yesterday. The hiring manager will share a decision " +
        "by next Wednesday. If you have questions, call me at 044-2811-3344 or see https://harborhealth.in/careers.\n\nThanks,\nGeorge Thomas",
    },
  },
  {
    id: "O17",
    label: "ordinary",
    category: "contrasting clause, safe",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Lotus Design Studio",
      jobTitle: "UX Intern",
      jobDescription:
        "Dear Ananya, thank you for your interest in the UX internship at Lotus Design Studio. There is no registration fee, but please bring " +
        "your college ID to the interview on Tuesday. Write to careers@lotusdesign.studio or visit https://lotusdesign.studio.\n\nRegards,\nRohan Das",
    },
  },
  {
    id: "O18",
    label: "ordinary",
    category: "company newsletter",
    expectedTransparency: "Not Assessed",
    input: {
      companyName: "Greenleaf Foods",
      jobTitle: "",
      jobDescription:
        "Greenleaf Foods opened a new warehouse in Pune this quarter. Thanks to everyone who helped with the move and the inventory audit.",
    },
  },
  {
    id: "O19",
    label: "ordinary",
    category: "matching sender domain",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Orbit Retail",
      jobTitle: "Merchandising Intern",
      recruiterEmail: "shreya.k@orbitretail.com",
      companyWebsite: "https://www.orbitretail.com",
      jobDescription:
        "Hello Dev, we are happy to invite you to the second interview for the Merchandising internship at Orbit Retail. " +
        "The interview will be at our Bengaluru office on Monday. The internship stipend is ₹15,000 per month.\n\nRegards,\nShreya Kulkarni",
    },
  },
  {
    id: "O20",
    label: "ordinary",
    category: "offer with joining formalities",
    expectedTransparency: "Information Available",
    input: {
      companyName: "Harbor Health",
      jobTitle: "Billing Associate",
      recruiterEmail: "recruitment@harborhealth.in",
      companyWebsite: "https://harborhealth.in",
      jobDescription:
        "Dear Kiran, we are pleased to offer you the Billing Associate position at Harbor Health with an annual salary of INR 3,60,000. " +
        "Joining formalities, including document verification, will be completed at our office on your first day. " +
        "There is no fee at any stage of our hiring process.\n\nSincerely,\nMaya Pillai",
    },
  },
];
