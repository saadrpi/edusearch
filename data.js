// EduSearch dataset — indicative total tuition (BDT) for full undergraduate programmes.
// Figures are approximate estimates for planning only. Fees change every intake and
// depend on waivers, so always confirm with the university before applying.
// Format per programme: [subjectCode, totalCredits, totalFeeBDT]

const SUBJECTS = {
  CSE:  { name: "Computer Science & Engineering", short: "CSE", years: 4, group: "Engineering" },
  EEE:  { name: "Electrical & Electronic Engineering", short: "EEE", years: 4, group: "Engineering" },
  CE:   { name: "Civil Engineering", short: "Civil", years: 4, group: "Engineering" },
  ARCH: { name: "Architecture", short: "Architecture", years: 5, group: "Engineering" },
  BBA:  { name: "Business Administration (BBA)", short: "BBA", years: 4, group: "Business" },
  ECO:  { name: "Economics", short: "Economics", years: 4, group: "Business" },
  ENG:  { name: "English", short: "English", years: 4, group: "Arts" },
  MED:  { name: "Media & Journalism", short: "Media", years: 4, group: "Arts" },
  LAW:  { name: "Law (LLB Hons)", short: "Law", years: 4, group: "Arts" },
  PHR:  { name: "Pharmacy (B.Pharm)", short: "Pharmacy", years: 4, group: "Health" }
};

const UNIVERSITIES = [
  { id: "nsu", name: "North South University", short: "NSU", city: "Dhaka", area: "Bashundhara", founded: 1992, web: "https://www.northsouth.edu",
    p: [["CSE",130,1120000],["EEE",130,1120000],["CE",140,1150000],["BBA",120,1050000],["ECO",120,950000],["ENG",123,800000],["PHR",160,1350000],["ARCH",170,1450000],["LAW",130,950000],["MED",123,850000]] },
  { id: "bracu", name: "BRAC University", short: "BRACU", city: "Dhaka", area: "Merul Badda", founded: 2001, web: "https://www.bracu.ac.bd",
    p: [["CSE",136,1180000],["EEE",136,1180000],["BBA",130,1100000],["ECO",120,950000],["ENG",120,850000],["PHR",164,1300000],["ARCH",207,1600000],["LAW",135,1000000]] },
  { id: "iub", name: "Independent University, Bangladesh", short: "IUB", city: "Dhaka", area: "Bashundhara", founded: 1993, web: "https://www.iub.edu.bd",
    p: [["CSE",140,980000],["EEE",140,980000],["BBA",130,950000],["ECO",125,900000],["ENG",123,800000],["PHR",165,1150000],["MED",123,850000]] },
  { id: "ewu", name: "East West University", short: "EWU", city: "Dhaka", area: "Aftabnagar", founded: 1996, web: "https://www.ewubd.edu",
    p: [["CSE",140,780000],["EEE",140,780000],["CE",160,820000],["BBA",123,720000],["ECO",120,600000],["ENG",123,520000],["PHR",160,950000],["LAW",135,680000]] },
  { id: "aiub", name: "American International University-Bangladesh", short: "AIUB", city: "Dhaka", area: "Kuril", founded: 1994, web: "https://www.aiub.edu",
    p: [["CSE",148,980000],["EEE",160,980000],["BBA",148,870000],["ARCH",190,1100000],["ECO",130,700000],["ENG",130,600000],["LAW",130,750000]] },
  { id: "uiu", name: "United International University", short: "UIU", city: "Dhaka", area: "Satarkul, Badda", founded: 2003, web: "https://www.uiu.ac.bd",
    p: [["CSE",137,720000],["EEE",140,720000],["CE",150,730000],["BBA",124,650000],["ECO",124,550000],["ENG",123,450000],["MED",123,500000]] },
  { id: "diu", name: "Daffodil International University", short: "DIU", city: "Dhaka", area: "Ashulia, Savar", founded: 2002, web: "https://daffodilvarsity.edu.bd",
    p: [["CSE",151,670000],["EEE",150,620000],["CE",160,650000],["BBA",128,560000],["ENG",126,430000],["PHR",160,760000],["ARCH",186,760000],["LAW",135,500000],["MED",125,450000]] },
  { id: "ulab", name: "University of Liberal Arts Bangladesh", short: "ULAB", city: "Dhaka", area: "Mohammadpur", founded: 2004, web: "https://ulab.edu.bd",
    p: [["CSE",140,780000],["EEE",140,760000],["BBA",126,720000],["ENG",123,560000],["MED",123,620000]] },
  { id: "aust", name: "Ahsanullah University of Science & Technology", short: "AUST", city: "Dhaka", area: "Tejgaon", founded: 1995, web: "https://www.aust.edu",
    p: [["CSE",160,620000],["EEE",160,620000],["CE",160,620000],["ARCH",190,720000],["BBA",140,530000]] },
  { id: "uap", name: "University of Asia Pacific", short: "UAP", city: "Dhaka", area: "Farmgate", founded: 1996, web: "https://www.uap-bd.edu",
    p: [["CSE",160,750000],["EEE",160,750000],["CE",160,750000],["ARCH",190,860000],["PHR",160,820000],["BBA",136,620000],["ENG",136,480000],["LAW",135,600000]] },
  { id: "seu", name: "Southeast University", short: "SEU", city: "Dhaka", area: "Tejgaon", founded: 2002, web: "https://www.seu.edu.bd",
    p: [["CSE",148,560000],["EEE",148,560000],["BBA",130,460000],["ENG",127,340000],["PHR",160,650000],["LAW",135,420000]] },
  { id: "gub", name: "Green University of Bangladesh", short: "GUB", city: "Dhaka", area: "Purbachal", founded: 2003, web: "https://green.edu.bd",
    p: [["CSE",146,560000],["EEE",145,550000],["BBA",130,450000],["ENG",126,330000],["LAW",135,400000],["MED",125,380000]] },
  { id: "stamford", name: "Stamford University Bangladesh", short: "Stamford", city: "Dhaka", area: "Siddeswari", founded: 2002, web: "https://www.stamforduniversity.edu.bd",
    p: [["CSE",160,520000],["EEE",160,500000],["CE",160,520000],["BBA",136,430000],["PHR",160,640000],["ARCH",180,640000],["ENG",136,330000],["LAW",135,400000],["MED",136,360000]] },
  { id: "bubt", name: "Bangladesh University of Business & Technology", short: "BUBT", city: "Dhaka", area: "Mirpur", founded: 2003, web: "https://www.bubt.edu.bd",
    p: [["CSE",156,470000],["EEE",156,460000],["CE",162,480000],["BBA",136,380000],["ECO",128,300000],["ENG",128,280000],["LAW",135,330000]] },
  { id: "sub", name: "State University of Bangladesh", short: "SUB", city: "Dhaka", area: "Dhanmondi", founded: 2002, web: "https://www.sub.edu.bd",
    p: [["CSE",156,520000],["PHR",162,720000],["BBA",128,420000],["ENG",128,330000],["ARCH",180,680000],["MED",128,380000],["LAW",135,420000]] },
  { id: "edu", name: "East Delta University", short: "EDU", city: "Chattogram", area: "Noman Society", founded: 2006, web: "https://eastdelta.edu.bd",
    p: [["CSE",136,620000],["EEE",136,600000],["BBA",126,560000],["ENG",120,420000],["ECO",120,450000]] },
  { id: "pu", name: "Premier University", short: "PU", city: "Chattogram", area: "Chawkbazar", founded: 2001, web: "https://puc.ac.bd",
    p: [["CSE",160,430000],["EEE",160,420000],["CE",160,440000],["BBA",136,340000],["ENG",136,260000],["LAW",135,300000],["ARCH",180,520000]] },
  { id: "iiuc", name: "International Islamic University Chittagong", short: "IIUC", city: "Chattogram", area: "Kumira", founded: 1995, web: "https://www.iiuc.ac.bd",
    p: [["CSE",160,460000],["EEE",160,450000],["CE",160,460000],["BBA",136,360000],["ECO",136,280000],["ENG",136,260000],["PHR",160,560000],["LAW",135,320000]] },
  { id: "mu", name: "Metropolitan University", short: "MU", city: "Sylhet", area: "Bateshwar", founded: 2003, web: "https://www.metrouni.edu.bd",
    p: [["CSE",148,400000],["EEE",148,390000],["BBA",136,330000],["ENG",128,260000],["ECO",128,260000],["LAW",135,300000]] },
  { id: "lu", name: "Leading University", short: "LU", city: "Sylhet", area: "Ragib Nagar", founded: 2001, web: "https://www.lus.ac.bd",
    p: [["CSE",160,380000],["EEE",160,370000],["CE",160,390000],["BBA",136,310000],["ENG",128,240000],["ARCH",180,480000],["LAW",135,290000]] },
  { id: "vu", name: "Varendra University", short: "VU", city: "Rajshahi", area: "Chandrima", founded: 2012, web: "https://vu.edu.bd",
    p: [["CSE",150,420000],["EEE",150,410000],["PHR",160,560000],["BBA",128,330000],["ENG",128,260000],["LAW",135,300000]] },
  { id: "nubt", name: "Northern University of Business & Technology Khulna", short: "NUBTK", city: "Khulna", area: "Sonadanga", founded: 2012, web: "https://nubtkhulna.ac.bd",
    p: [["CSE",155,360000],["EEE",155,350000],["CE",155,370000],["BBA",128,280000],["ENG",128,220000]] }
];
