import type { ReadKey, ReadSibling } from "./readBiodata";

/**
 * Made-up biodatas in the styles families send on WhatsApp, with what a careful
 * person would read in each. Used only by the tests. No real family is in here.
 */
export type Sample = {
  style: string;
  text: string;
  /** A list is a question: these are the meanings the family has to choose from. */
  fields: Partial<Record<ReadKey, string | string[]>>;
  siblings?: Array<Partial<ReadSibling>>;
  /** Words clear in meaning, but not in whose they are. */
  whose?: string[];
  /** Every line that has to be shown as not placed. */
  leftovers?: string[];
};

const bro = (more: Partial<ReadSibling> = {}): Partial<ReadSibling> => ({ relation: "brother", ...more });
const sis = (more: Partial<ReadSibling> = {}): Partial<ReadSibling> => ({ relation: "sister", ...more });

export const samples: Sample[] = [
  {
    style: "dashes without spaces",
    text: `BIODATA
Name- Asha Sharma
DOB--15-08-1998
Time-10:30 AM
Place-Jaipur
Height-5'4"
Education- B.Com
Occupation- Accountant
Father- Ramesh Sharma
Mother- Sunita Sharma
Gotra- Kashyap
Contact- 9000000001`,
    fields: {
      fullName: "Asha Sharma", dob: "1998-08-15", birthTime: "10:30", birthPlace: "Jaipur", height: "5'4\"", education: "Bachelor's", degree: "B.Com",
      profession: "Accountant", fatherName: "Ramesh Sharma", motherName: "Sunita Sharma", gotra: "Kashyap", phone: "9000000001"
    }
  },
  {
    style: "colons, parents' work in brackets, gotras under a heading",
    text: `*BIODATA*
*Name:* Kavya Gupta
*Date of birth:* 3Jan 2001
*Height:* 5’2”
*Marital status:* Unmarried
*Education:* M.Sc, Example University, Kota
*Work:* Teacher
*Father:* Mahesh Gupta (Business)
*Mother:* Rekha Gupta (Homemaker)
*Brother:* 1, married

*Gotra*
Self: Garg
Mother: Goyal
Dadi: Bansal
Nani: Mittal`,
    fields: {
      fullName: "Kavya Gupta", dob: "2001-01-03", height: "5'2\"", maritalStatus: "never_married", education: "Master's", degree: "M.Sc, Example University, Kota",
      profession: "Teacher", fatherName: "Mahesh Gupta", fatherOccupation: "Business", motherName: "Rekha Gupta", motherOccupation: "Homemaker",
      gotra: "Garg", motherGotra: "Goyal", dadiGotra: "Bansal", naniGotra: "Mittal"
    },
    siblings: [bro({ maritalStatus: "married" })]
  },
  {
    style: "emoji bullets, occupation on the parent's line, two phones",
    text: `🙏 Shree Ganesh 🙏
👉 Name : Neha Verma
🎂 DOB : 22/11/1997
⏰ Birth time : 11.45 pm
📍 Birth place : Kanpur
📏 Height : 5.3
⚖️ Weight : 54 kg
🎓 Qualification : MBA
💼 Job : HR Executive, Example Pvt Ltd
👨 Father : Suresh Verma Occupation : Retired Bank Officer
👩 Mother : Anita Verma Occupation : House wife
📞 Contact : 9000000001, 9000000002`,
    fields: {
      fullName: "Neha Verma", dob: "1997-11-22", birthTime: "23:45", birthPlace: "Kanpur", height: "5'3\"", education: "Master's", degree: "MBA",
      profession: "HR Executive, Example Pvt Ltd", fatherName: "Suresh Verma", fatherOccupation: "Retired Bank Officer", motherName: "Anita Verma",
      motherOccupation: "House wife", phone: "9000000001", secondPhone: "9000000002"
    },
    leftovers: ["Weight: 54 kg"]
  },
  {
    style: "a date that can be April or May",
    text: `Name: Ritu Saxena
DOB: 04-05-1999
Birth time: 6:15
Height: 5 ft 5 in
Education: B.Tech (CS)
Father's name: Mr. Anil Saxena
Father's occupation: Govt. service
Mother's name: Mrs. Poonam Saxena
Mother's occupation: Homemaker
Sister: 1 (unmarried)
Location: Lucknow`,
    fields: {
      fullName: "Ritu Saxena", dob: ["1999-05-04", "1999-04-05"], birthTime: ["06:15", "18:15"], height: "5'5\"", degree: "B.Tech (CS)",
      education: "Bachelor's", fatherName: "Mr. Anil Saxena", fatherOccupation: "Govt. service", motherName: "Mrs. Poonam Saxena", motherOccupation: "Homemaker", location: "Lucknow"
    },
    siblings: [sis({ maritalStatus: "not_married" })]
  },
  {
    style: "all in Hindi",
    text: `।। श्री गणेशाय नमः ।।
बायोडाटा
नाम : पूजा मिश्रा
जन्म तिथि : १५ अगस्त १९९६
जन्म समय : सुबह 7:20
जन्म स्थान : प्रयागराज
कद : 5 फीट 4 इंच
शिक्षा : एम.ए., नमूना महाविद्यालय
पेशा : शिक्षिका
पिता का नाम : श्री राजेश मिश्रा (व्यापार)
माता का नाम : श्रीमती सुमन मिश्रा (गृहिणी)
भाई : 1 (अविवाहित)
बहन : 2 (विवाहित)
गोत्र : भारद्वाज
मांगलिक : नहीं
मोबाइल : ९०००००००१२`,
    fields: {
      fullName: "पूजा मिश्रा", dob: "1996-08-15", birthTime: "07:20", birthPlace: "प्रयागराज", height: "5'4\"", education: "Master's",
      degree: "एम.ए., नमूना महाविद्यालय", profession: "शिक्षिका", fatherName: "श्री राजेश मिश्रा", fatherOccupation: "व्यापार", motherName: "श्रीमती सुमन मिश्रा",
      motherOccupation: "गृहिणी", gotra: "भारद्वाज", marsDosha: "no", phone: "9000000012"
    },
    siblings: [bro({ maritalStatus: "not_married" }), sis({ maritalStatus: "married" }), sis({ maritalStatus: "married" })]
  },
  {
    style: "Hindi and English mixed",
    text: `Naam - Rohit Agarwal
Janam tithi - 9 March 1995
Janam samay - raat 11:10
Janam sthan - Agra
Lambai - 5'9
Shiksha - CA
Kaam - Example & Co. mein CA
Pita ka naam - Vinod Agarwal, Business
Mata ka naam - Seema Agarwal, Homemaker
Behan - 1 married
Gotra - Singhal
Mama ka gotra - Goyal
Income - 18 LPA`,
    fields: {
      fullName: "Rohit Agarwal", dob: "1995-03-09", birthTime: "23:10", birthPlace: "Agra", height: "5'9\"", education: "Professional Degree", degree: "CA",
      profession: "Example & Co. mein CA", fatherName: "Vinod Agarwal", fatherOccupation: "Business", motherName: "Seema Agarwal", motherOccupation: "Homemaker",
      gotra: "Singhal", motherGotra: "Goyal", income: "18 LPA"
    },
    siblings: [sis({ maritalStatus: "married" })]
  },
  {
    style: "everything about the birth on one line, sections with headings",
    text: `Personal Details
Full Name :- Sneha Kulkarni
Date & Time of Birth :- 12th March 1999, 4:05 PM, Pune
Religion/Caste :- Hindu, Example community
Height :- 163 cm
Complexion :- Fair

Family Details
Father Name :- Prakash Kulkarni
Occupation :- Business
Mother Name :- Vidya Kulkarni
Occupation :- Teacher
Native Place :- Satara

Professional Details
Education :- BE Computer
Working at :- Example Software, Pune
Salary :- 9.5 LPA`,
    fields: {
      fullName: "Sneha Kulkarni", dob: "1999-03-12", birthTime: "16:05", birthPlace: "Pune", religion: "Hindu", caste: "Example community", height: "5'4\"",
      fatherName: "Prakash Kulkarni", motherName: "Vidya Kulkarni", location: "Satara", education: "Bachelor's", degree: "BE Computer",
      profession: "Example Software, Pune", income: "9.5 LPA"
    },
    whose: ["Business", "Teacher"],
    leftovers: ["Complexion: Fair"]
  },
  {
    style: "no signs at all between label and detail",
    text: `Name Pooja Rathore
DOB 28 Feb 2000
Height 5.6
Education MA B.Ed
Father name Mohan Rathore
Mother name Geeta Rathore
Caste Rajput
Mobile 90000 00003`,
    fields: {
      fullName: "Pooja Rathore", dob: "2000-02-28", height: "5'6\"", education: "Master's", degree: "MA B.Ed", fatherName: "Mohan Rathore",
      motherName: "Geeta Rathore", caste: "Rajput", phone: "9000000003"
    }
  },
  {
    style: "several details on each line",
    text: `Name: Aman Jain | DOB: 17.06.1994 | Height: 5'10"
Education: MBBS, MD | Work: Doctor, Example Hospital, Indore
Father: Dr. Sanjay Jain (Doctor) | Mother: Meena Jain (Housewife)
Brothers: 2 (1 married, 1 unmarried) | Sisters: None
Religion: Jain | Manglik: No
Contact: +91 90000 00004 (Father) / 09000000005`,
    fields: {
      fullName: "Aman Jain", dob: "1994-06-17", height: "5'10\"", education: "Professional Degree", degree: "MBBS, MD", profession: "Doctor, Example Hospital, Indore",
      fatherName: "Dr. Sanjay Jain", fatherOccupation: "Doctor", motherName: "Meena Jain", motherOccupation: "Housewife", religion: "Jain", marsDosha: "no",
      phone: "9000000004", secondPhone: "9000000005"
    },
    siblings: [bro({ maritalStatus: "married" }), bro({ maritalStatus: "not_married" })]
  },
  {
    style: "brothers and sisters with names",
    text: `*Bio-data*
▪️ Name – Divya Nair
▪️ Date of Birth – 1998-12-05
▪️ Height – 5 feet 1 inch
▪️ Qualification – B.Sc Nursing
▪️ Occupation – Staff Nurse
▪️ Father – Late Shri Gopal Nair
▪️ Mother – Lata Nair – Homemaker
▪️ Elder Brother – Arun Nair (Engineer), married
▪️ Younger Sister – Maya Nair (Student)
▪️ Address – Example Nagar, Kochi
▪️ Expectation – Well educated, caring family`,
    fields: {
      fullName: "Divya Nair", dob: "1998-12-05", height: "5'1\"", education: "Bachelor's", degree: "B.Sc Nursing", profession: "Staff Nurse",
      fatherName: "Late Shri Gopal Nair", motherName: "Lata Nair", motherOccupation: "Homemaker", location: "Example Nagar, Kochi", lookingFor: "Well educated, caring family"
    },
    siblings: [bro({ name: "Arun Nair", occupation: "Engineer", maritalStatus: "married" }), sis({ name: "Maya Nair", occupation: "Student" })]
  },
  {
    style: "headings with the detail on the next line",
    text: `Name
Simran Kaur
Date of birth
7 September 1996
Religion
Sikh
Education
B.Com from Example College
M.Com from Example University
Father
Name: Harpreet Singh
Occupation: Transport business
Mother
Name: Jasbir Kaur
Occupation: Homemaker
Looking for
A settled boy in Punjab
or Delhi`,
    fields: {
      fullName: "Simran Kaur", dob: "1996-09-07", religion: "Sikh", education: "Master's", degree: "B.Com from Example College, M.Com from Example University",
      fatherName: "Harpreet Singh", fatherOccupation: "Transport business", motherName: "Jasbir Kaur", motherOccupation: "Homemaker", lookingFor: "A settled boy in Punjab or Delhi"
    }
  },
  {
    style: "gotras on one line, three phone numbers",
    text: `नाम- नेहा शर्मा
DOB- 25/12/1999
Height- 5’3
Education- M.Com, B.Ed.
Gotra- Self: Vashishth, Mother: Kaushik, Dadi: Bhardwaj, Nani: Gautam
पिता- श्री मुकेश शर्मा, नौकरी
माता- श्रीमती कविता शर्मा, गृहिणी
Contact- 9000000001 / 9000000002 / 9000000003`,
    fields: {
      fullName: "नेहा शर्मा", dob: "1999-12-25", height: "5'3\"", education: "Master's", degree: "M.Com, B.Ed.", gotra: "Vashishth", motherGotra: "Kaushik",
      dadiGotra: "Bhardwaj", naniGotra: "Gautam", fatherName: "श्री मुकेश शर्मा", fatherOccupation: "नौकरी", motherName: "श्रीमती कविता शर्मा", motherOccupation: "गृहिणी",
      phone: ["9000000001", "9000000002", "9000000003"], secondPhone: ["9000000001", "9000000002", "9000000003"]
    }
  },
  {
    style: "a divorced person, income in dollars, an email",
    text: `Name: Vikram Mehta
Age: 34
DOB: 2 Oct 1992
Marital Status: Divorced
Height: 5'11"
Education: MS, Example State University
Job: Software Engineer, Example Inc, Texas
Income: USD 120,000 per year
Father: Kishore Mehta – Retired
Mother: Nisha Mehta – Homemaker
Siblings: 1 elder brother (married), 1 younger sister (unmarried)
Email: vikram@example.com
Phone: +1 555 010 0199
WhatsApp: 9000000006`,
    fields: {
      fullName: "Vikram Mehta", dob: "1992-10-02", maritalStatus: "divorced", height: "5'11\"", education: ["Professional Degree", "Master's"], degree: "MS, Example State University",
      profession: "Software Engineer, Example Inc, Texas", income: "USD 120,000 per year", fatherName: "Kishore Mehta", fatherOccupation: "Retired",
      motherName: "Nisha Mehta", motherOccupation: "Homemaker", email: "vikram@example.com", phone: "9000000006"
    },
    siblings: [bro({ maritalStatus: "married" }), sis({ maritalStatus: "not_married" })],
    leftovers: ["Age: 34", "Phone: +1 555 010 0199"]
  },
  {
    style: "the name alone on top, a home address and the horoscope",
    text: `Ankita Joshi

Born on 11 July 1997 at 2:40 am in Dehradun
Rashi: Kanya
Nakshatra: Hasta
Gan: Dev
Non Manglik
Height: 5' 4"
Weight: 52 kg
B.Tech, working as analyst in Example Bank
Father: Business
Mother: Teacher
Family: Joint
Address: 12 Example Road, Dehradun`,
    fields: {
      dob: "1997-07-11", birthTime: "02:40", marsDosha: "no", height: "5'4\"", fatherOccupation: "Business", motherOccupation: "Teacher",
      familyType: "Joint", location: "12 Example Road, Dehradun"
    },
    whose: ["Ankita Joshi"],
    leftovers: ["Rashi: Kanya", "Nakshatra: Hasta", "Gan: Dev", "Weight: 52 kg", "B.Tech, working as analyst in Example Bank", "Born on: Dehradun"]
  },
  {
    style: "copied out of a chat, numbered",
    text: `[12/03/26, 10:15:02 am] Mausi: 1. Name: Priya Yadav
2. Birth date: 30-01-98
3. Birth place: Gurugram
4. Height: 5-3
5. Qualification: Post Graduate
6. Occupation: Not working
7. Father's Name: Dinesh Yadav (Farmer)
8. Mother's Name: Kamla Devi (House Wife)
9. Brother: Two, both married
10. Gotra: Self - Rao, Nani - Dagar
11. Hobbies: Cooking, music`,
    fields: {
      fullName: "Priya Yadav", dob: "1998-01-30", birthPlace: "Gurugram", height: "5'3\"", education: "Master's", profession: "Not working", fatherName: "Dinesh Yadav",
      fatherOccupation: "Farmer", motherName: "Kamla Devi", motherOccupation: "House Wife", gotra: "Rao", naniGotra: "Dagar"
    },
    siblings: [bro({ maritalStatus: "married" }), bro({ maritalStatus: "married" })],
    leftovers: ["Hobbies: Cooking, music"]
  },
  {
    style: "made by Rishte itself",
    text: `BIODATA
Name: Asha Sharma
Date of birth: 12 March 1999
Birth place: Jaipur
Height: 5'4"
Marital status: Never married
Caste: Example community
Education: B.Com, Example College, Jaipur
Work: Accountant
Income: 5-10 LPA
Father: Ramesh Sharma (Business)
Mother: Sunita Sharma (Homemaker)
Brother: 2, married
Sister: Meera (Teacher), not married
Family type: Joint
Location: Jaipur
Gotra
Self: Kashyap
Mother: Vatsa
Dadi: Garg
Nani: Kaushik
Looking for: A kind family in Jaipur
Weight: 55 kg
Phone: 9000000001
Second phone number: 9000000002

Private link: https://rishte.daanyam.in/share/example

Made free on Rishte: rishte.daanyam.in`,
    fields: {
      fullName: "Asha Sharma", dob: "1999-03-12", birthPlace: "Jaipur", height: "5'4\"", maritalStatus: "never_married", caste: "Example community", education: "Bachelor's",
      degree: "B.Com, Example College, Jaipur", profession: "Accountant", income: "5-10 LPA", fatherName: "Ramesh Sharma", fatherOccupation: "Business",
      motherName: "Sunita Sharma", motherOccupation: "Homemaker", familyType: "Joint", location: "Jaipur", gotra: "Kashyap", motherGotra: "Vatsa", dadiGotra: "Garg",
      naniGotra: "Kaushik", lookingFor: "A kind family in Jaipur", phone: "9000000001", secondPhone: "9000000002"
    },
    siblings: [bro({ maritalStatus: "married" }), bro({ maritalStatus: "married" }), sis({ name: "Meera", occupation: "Teacher", maritalStatus: "not_married" })],
    leftovers: ["Weight: 55 kg"]
  }
];

/** Written after the reader worked on the ones above, to see how it does on styles it was not made for. */
export const newSamples: Sample[] = [
  {
    style: "capital letters, equals signs",
    text: `NAME = SHREYA PATIL
D.O.B. = 14/02/2000
BIRTH TIME = 09.05 AM
BIRTH PLACE = NASHIK
HEIGHT = 5'1
COLOUR = WHEATISH
EDUCATION = B.E. (CIVIL)
JOB = SITE ENGINEER
FATHER = SUNIL PATIL (FARMER)
MOTHER = SHOBHA PATIL (HOUSEWIFE)
BROTHER = ONE (UNMARRIED)
MO. = 90000-00007`,
    fields: {
      fullName: "SHREYA PATIL", dob: "2000-02-14", birthTime: "09:05", birthPlace: "NASHIK", height: "5'1\"", education: "Bachelor's", degree: "B.E. (CIVIL)",
      profession: "SITE ENGINEER", fatherName: "SUNIL PATIL", fatherOccupation: "FARMER", motherName: "SHOBHA PATIL", motherOccupation: "HOUSEWIFE", phone: "9000000007"
    },
    siblings: [bro({ maritalStatus: "not_married" })],
    leftovers: ["COLOUR: WHEATISH"]
  },
  {
    style: "a long home address, a landline, maternal family",
    text: `Name of Girl : Isha Tiwari
Date of Birth : 05.05.1998 (Tuesday)
Time of Birth : 12:35 (Night)
Place of Birth : Varanasi (U.P.)
Height : 5ft 3inch
Educational Qualification : M.A. (English), B.Ed from Example University
Father's Name : Shri Ashok Tiwari
Father's Occupation : Lecturer (Retd.)
Mother's Name : Smt. Usha Tiwari
Mama : Shri Hari Pandey, Allahabad
Gotra : Shandilya
Permanent Address : 4/12 Example Colony, Varanasi
Phone : 0542-2345678, 9000000008`,
    fields: {
      fullName: "Isha Tiwari", dob: "1998-05-05", birthTime: "00:35", birthPlace: "Varanasi (U.P.)", height: "5'3\"", education: "Master's",
      degree: "M.A. (English), B.Ed from Example University", fatherName: "Shri Ashok Tiwari", fatherOccupation: "Lecturer (Retd.)", motherName: "Smt. Usha Tiwari",
      gotra: "Shandilya", location: "4/12 Example Colony, Varanasi", phone: "9000000008"
    },
    leftovers: ["Mama: Shri Hari Pandey, Allahabad", "Phone: 0542-2345678"]
  },
  {
    style: "Hindi with dashes and no colons",
    text: `🌸 परिचय पत्र 🌸
नाम - राहुल वर्मा
जन्म तारीख - 09-10-1995
जन्म का समय - शाम 5 बजे
जन्म स्थान - भोपाल
लंबाई - 5'8"
योग्यता - बी.टेक
व्यवसाय - सॉफ्टवेयर इंजीनियर
वार्षिक आय - 8 लाख
पिताजी - श्री मनोज वर्मा (सरकारी नौकरी)
माताजी - श्रीमती रीता वर्मा (गृहिणी)
भाई - नहीं
बहन - एक (विवाहित)
गोत्र - कश्यप
मामा का गोत्र - वत्स
संपर्क - 9000000009 (पिता)`,
    fields: {
      fullName: "राहुल वर्मा", dob: ["1995-10-09", "1995-09-10"], birthTime: "17:00", birthPlace: "भोपाल", height: "5'8\"", education: "Bachelor's", degree: "बी.टेक",
      profession: "सॉफ्टवेयर इंजीनियर", income: "8 लाख", fatherName: "श्री मनोज वर्मा", fatherOccupation: "सरकारी नौकरी", motherName: "श्रीमती रीता वर्मा", motherOccupation: "गृहिणी",
      gotra: "कश्यप", motherGotra: "वत्स", phone: "9000000009"
    },
    siblings: [sis({ maritalStatus: "married" })]
  },
  {
    style: "written as sentences",
    text: `Hello ji, sharing my daughter's biodata.
She is Tanvi Desai, born 23rd June 1999 in Surat.
Height 5'2, B.Des from Example Institute.
Working as a designer in Ahmedabad.
Father Nilesh Desai has a textile business.
We are looking for a well settled Gujarati family.
Please call 9000000010.`,
    // Sentences are for the family to place, the birth date in one of them too.
    fields: { height: "5'2\"", phone: "9000000010" },
    leftovers: [
      "Hello ji, sharing my daughter's biodata.", "She is Tanvi Desai, born 23rd June 1999 in Surat.", "Height: B.Des from Example Institute.", "Working as a designer in Ahmedabad.",
      "Father Nilesh Desai has a textile business.", "We are looking for a well settled Gujarati family."
    ]
  },
  {
    style: "a widow with a child",
    text: `Name: Farah Khan
DOB: 19 Nov 1990
Religion: Muslim
Community: Example
Marital status: Widow, one daughter (6 years)
Height: 5 feet
Education: Graduate
Profession: Runs a boutique
Father: Late Imran Khan
Mother: Salma Khan
Brothers: 3 (2 married)
Partner preference: Someone kind, open to a child
City: Bhopal
Mobile: 9000000011`,
    fields: {
      fullName: "Farah Khan", dob: "1990-11-19", religion: "Muslim", caste: "Example", height: "5'0\"", education: "Bachelor's", profession: "Runs a boutique",
      fatherName: "Late Imran Khan", motherName: "Salma Khan", lookingFor: "Someone kind, open to a child", location: "Bhopal", phone: "9000000011"
    },
    siblings: [bro({ maritalStatus: "married" }), bro({ maritalStatus: "married" }), bro()],
    leftovers: ["Marital status: Widow, one daughter (6 years)"]
  },
  {
    style: "arrows and details run together",
    text: `➡️Name:Mehul Shah ➡️DOB:8Aug1996 ➡️Time:3:15pm ➡️Place:Rajkot
➡️Height:5’7” ➡️Weight:68kg
➡️Education:B.Com,CA ➡️Occupation:CA practice
➡️Father:Jignesh Shah(Business) ➡️Mother:Hina Shah(Homemaker)
➡️Sister:Riya Shah(Doctor)
➡️Caste:Jain`,
    fields: {
      fullName: "Mehul Shah", dob: "1996-08-08", birthTime: "15:15", birthPlace: "Rajkot", height: "5'7\"", education: "Professional Degree", degree: "B.Com,CA",
      profession: "CA practice", fatherName: "Jignesh Shah", fatherOccupation: "Business", motherName: "Hina Shah", motherOccupation: "Homemaker", caste: "Jain"
    },
    siblings: [sis({ name: "Riya Shah", occupation: "Doctor" })],
    leftovers: ["Weight: 68kg"]
  },
  {
    style: "two numbers with names, two places, two heights",
    text: `Candidate Name: Nikhil Rao
DOB: March 5, 1993
Height: 5'9" (175 cm)
Education: B.Arch
College: Example School of Architecture
Company: Example Studio
Designation: Senior Architect
Package: 14 lakhs
Father Name: Raghav Rao, Advocate
Mother Name: Latha Rao, Home Maker
Native: Mysuru
Current City: Bengaluru
Diet: Vegetarian
Call: Raghav 9000000013, Latha 9000000014`,
    fields: {
      fullName: "Nikhil Rao", dob: "1993-03-05", height: "5'9\"", education: "Bachelor's", degree: "B.Arch, Example School of Architecture",
      profession: "Example Studio, Senior Architect", income: "14 lakhs", fatherName: "Raghav Rao", fatherOccupation: "Advocate", motherName: "Latha Rao", motherOccupation: "Home Maker",
      location: ["Mysuru", "Bengaluru"], phone: "9000000013", secondPhone: "9000000014"
    },
    leftovers: ["Diet: Vegetarian", "Call: Raghav, Latha"]
  },
  {
    style: "only a few details, some of them unclear",
    text: `Name: Sonal
Age: 27
Height: 5.4 approx
Status: Single
DOB: 1999
Siblings: 2
Gotra: Kashyap, Vatsa
Father: Shop`,
    fields: { fullName: "Sonal", height: "5'4\"", maritalStatus: ["never_married", "divorced", "widowed"], fatherName: "Shop" },
    leftovers: ["Age: 27", "Height: approx", "DOB: 1999", "Siblings: 2", "Gotra: Kashyap, Vatsa"]
  }
];
