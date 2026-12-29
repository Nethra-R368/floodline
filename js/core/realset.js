// 60 REAL rescue-related tweets from the 2015 Chennai floods (#ChennaiFloods, 2-3 December 2015), from the CC0 dataset
// github.com/OpenLinkedSocialData/ChennaiFloods_tw. Picked at random (seed 2015) from the 593 tweets that mention being stuck,
// rescue, water level or a vulnerable person AND contain a phone number; offers and helpline lists were left in, because real
// feeds are full of them. Person names, @handles, door numbers and every phone number were replaced with made-up ones (the same
// real number always maps to the same made-up number, so reposts stay detectable). Localities, streets and buildings are as written.
// Nobody can have the made-up numbers: mobiles start with 50 and landlines with 044 0 (scripts/safe_numbers.py).
// Hand-labelled AFTER the rules, prompt and gazetteer were written; nothing was tuned on this set.
// areaId null = the place is not one of FloodLine's 28 localities (area not scored). Only mobile numbers count as phones.
// household: messages with the same label are about the same people (used to score grouping of repeats).
export const REAL_SET = [
 {
  "text": "\"@user: any rescue team in perungalathur call dis 5006123814. Stucked in hme #ChennaiRainsHelp #ChennaiFloods #chennairain\"",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5006123814"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h0",
  "at": "2015-12-02T14:14"
 },
 {
  "text": "A handicap elder person is stuck in Velachery.. Need help.. Contact +915095617301 #ChennaiRainsHelp #ChennaiFloods #chennairain",
  "kind": "request",
  "areaId": "velachery",
  "phones": [
   "5095617301"
  ],
  "people": 1,
  "vulnerable": [
   "elderly",
   "disabled"
  ],
  "water": null,
  "household": "h1",
  "at": "2015-12-02T14:15"
 },
 {
  "text": "Anyone in Velachery that need a boat to rescue them, call 5011932122. Please share #ChennaiFloods @user @user @user",
  "kind": "offer",
  "areaId": "velachery",
  "phones": [
   "5011932122"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T14:15"
 },
 {
  "text": "#ChennaiFloods \"600 of us stuck in 2 adjacent buildings. 200 having no food water. Nandambakkam area. Call Kumar Bala: 50243 38233.\"",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5024338233"
  ],
  "people": 600,
  "vulnerable": [],
  "water": null,
  "household": "h3",
  "at": "2015-12-02T14:16"
 },
 {
  "text": "Stranded parents 21/6 12th avenue vaigai colony 1st cross st Ashok nagar Phones not working. 5042445201 #ChennaiRainsHelp #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5042445201"
  ],
  "people": 2,
  "vulnerable": [],
  "water": null,
  "household": "h4",
  "at": "2015-12-02T14:20"
 },
 {
  "text": "3 year old baby is in emergency in Madipakkam..they need boat services/doctor. Ph:5034214071 #ChennaiFloods @user",
  "kind": "request",
  "areaId": "madipakkam",
  "phones": [
   "5034214071"
  ],
  "people": null,
  "vulnerable": [
   "infant",
   "medical"
  ],
  "water": null,
  "household": "h5",
  "at": "2015-12-02T14:23"
 },
 {
  "text": "\"@user: Anyone in Velachery that need a boat to rescue them, call 5011932122. Please share #ChennaiFloods @user @user\"",
  "kind": "offer",
  "areaId": "velachery",
  "phones": [
   "5011932122"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T14:24"
 },
 {
  "text": "@user Help very urgent Ravi Flno No187,Srisaibalaji Nagar,Near Siva avenue,Palikaranai,Velacheri Contact 5004821840 #Chennaifloods",
  "kind": "request",
  "areaId": "pallikaranai",
  "phones": [
   "5004821840"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h7",
  "at": "2015-12-02T14:26"
 },
 {
  "text": "A pregnant lady needs help in chennai velachery 2nd main road. 5011445431 #ChennaiRainsHelp pls pls spread it ,,, #ChennaiFloods",
  "kind": "request",
  "areaId": "velachery",
  "phones": [
   "5011445431"
  ],
  "people": 1,
  "vulnerable": [
   "pregnant"
  ],
  "water": null,
  "household": "h8",
  "at": "2015-12-02T14:37"
 },
 {
  "text": "Priya G 5057347000..Arjun 50875 23243-needs rescue..TVH apartments OMR near TCS chennai one @user @user #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5057347000",
   "5087523243"
  ],
  "people": 2,
  "vulnerable": [],
  "water": null,
  "household": "h9",
  "at": "2015-12-02T15:29"
 },
 {
  "text": "#PrayforChennai AshokNagar 11th avenue,Vishal flats,10Kids 30adlts,grnd flr drwnd water in2 first floor,pls call 5057242361 #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5057242361"
  ],
  "people": 40,
  "vulnerable": [],
  "water": "roof",
  "household": "h10",
  "at": "2015-12-02T15:30"
 },
 {
  "text": "Mohan G (stranded at 146, defense coloy, 3rd street, Ekkadutangal, guindy, Ph # 5093683349 #ChennaiFloods #ChennaiRains @user",
  "kind": "request",
  "areaId": "ekkatuthangal",
  "phones": [
   "5093683349"
  ],
  "people": 1,
  "vulnerable": [],
  "water": null,
  "household": "h11",
  "at": "2015-12-02T15:35"
 },
 {
  "text": "#Pregnant lady in #labour pain Mukambikai Nagar, Ramapuram ( 5062150343) #ChennaiRainsHelp #ChennaiFloods #Chennai",
  "kind": "request",
  "areaId": "ramapuram",
  "phones": [
   "5062150343"
  ],
  "people": 1,
  "vulnerable": [
   "pregnant"
  ],
  "water": null,
  "household": "h12",
  "at": "2015-12-02T15:47"
 },
 {
  "text": "Urgent: Mother & 4 weeks old baby stuck in terrace Janakiraman St, Jafferkhanpet 5069721318 #ChennaiRainsHelp #ChennaiFloods @user",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5069721318"
  ],
  "people": 2,
  "vulnerable": [
   "infant"
  ],
  "water": "roof",
  "household": "h13",
  "at": "2015-12-02T15:52"
 },
 {
  "text": "#ChennaiFloods #ChennaiRainsHelp INDIAN BANK ATM(Near Global hospital) 10-15 Need help, very urgent. Contact 5043934203, 5034923292",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5043934203",
   "5034923292"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h14",
  "at": "2015-12-02T15:52"
 },
 {
  "text": "HELP! Family with kid stuck behind Chennai Silks, Velachery.Vasu-5015589117 #ChennaiFloods #ChennaiRainsHelp #chennairain",
  "kind": "request",
  "areaId": "velachery",
  "phones": [
   "5015589117"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h15",
  "at": "2015-12-02T15:53"
 },
 {
  "text": "Family at 5/1 First floor,Logaiah St,Velayutham Colony, Saligramam.Ramu(5093019245) from CBE concerned #ChennaiRainsHelp #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5093019245"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h16",
  "at": "2015-12-02T15:53"
 },
 {
  "text": "People stranded - Defence officer's colony, Ekkattuthangal if can get in touch call 5016645034. #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": "ekkatuthangal",
  "phones": [
   "5016645034"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h17",
  "at": "2015-12-02T15:53"
 },
 {
  "text": "user: People stranded - Defence officer's colony, Ekkattuthangal if can get in touch call 5016645034. #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": "ekkatuthangal",
  "phones": [
   "5016645034"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h17",
  "at": "2015-12-02T15:54"
 },
 {
  "text": "People stranded @ Adyar,besant,omr,ecr & velachery call Anand R 5075544010 #ChennaiFloods #ChennaiRescue #ChennaiRainsHelp",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5075544010"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T15:59"
 },
 {
  "text": "#Chennairains #chennaifloods #chennairainshelp Pregnant lady stuck in 27 navarathna gardens ekkattuthangal, labour pain call5053144582",
  "kind": "request",
  "areaId": "ekkatuthangal",
  "phones": [
   "5053144582"
  ],
  "people": 1,
  "vulnerable": [
   "pregnant"
  ],
  "water": null,
  "household": "h20",
  "at": "2015-12-02T16:01"
 },
 {
  "text": "@user: Family stranded at no 64 balakrishnan st jafferkhan st contact Senthil 5050520435 #chennairainrelief2015 #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5050520435"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h21",
  "at": "2015-12-02T16:10"
 },
 {
  "text": "Pl help Ashok nagar -Thiru Nagar - Appar streetResidents are stranded on Terrace as water entered I floor. 05049591410 #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5049591410"
  ],
  "people": null,
  "vulnerable": [],
  "water": "roof",
  "household": "h22",
  "at": "2015-12-02T16:13"
 },
 {
  "text": "1000s people stranded n anakaputhur near arunmathi theatre #ChennaiFloods #chennaimicro 5048031380 @user",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5048031380"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h23",
  "at": "2015-12-02T16:22"
 },
 {
  "text": "RESCUE ASHOK NAGAR VenkatR 5032004193 Srinath 5022112767 RESCUE KK NAGAR Sam 5027021390 #ChennaiFloods #ChennaiRainsHelp #ChennaiRain",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5032004193",
   "5022112767",
   "5027021390"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T16:38"
 },
 {
  "text": "@user Stranded families Ph #: 5083175741 GA Avenue, Sri Meenakshi Nagar, Tambaram 63 #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": "tambaram",
  "phones": [
   "5083175741"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h25",
  "at": "2015-12-02T17:06"
 },
 {
  "text": "@user Stranded families Ph #: 5083175741 GA Avenue, Sri Meenakshi Nagar, Tambaram 63 #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": "tambaram",
  "phones": [
   "5083175741"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h25",
  "at": "2015-12-02T17:09"
 },
 {
  "text": "@user Stranded families Ph #: 5083175741 GA Avenue, Sri Meenakshi Nagar, Tambaram 63 #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": "tambaram",
  "phones": [
   "5083175741"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h25",
  "at": "2015-12-02T17:10"
 },
 {
  "text": "Rescue Boats reached #Jafferkhanpet Phone : 04406533519, 04401457031 Verified. #ChennaiFloods #ChennaiRainsHelp",
  "kind": "offer",
  "areaId": null,
  "phones": [],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T17:28"
 },
 {
  "text": "#RadioCityChennai Ramapuram Boat Rescue Number - 5063605153 Cr Iyer - OMR Boats Rescue 5080043752 #ChennaiFloods",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5063605153",
   "5080043752"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T17:44"
 },
 {
  "text": "People who are stranded and need boats contact commander iyer who is sending boats Contact 5080043752 #ChennaiRainsHelp #ChennaiFloods",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5080043752"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T17:52"
 },
 {
  "text": "Need Rescue Ganesh, Jayalakshmi apartment, 18/57, canal bank road, CIT Nagar - Ph - 5030234835 #ChennaiFloods via @user",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5030234835"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h31",
  "at": "2015-12-02T17:56"
 },
 {
  "text": "04400955571 west mambalam rescue number. Verified. #ChennaiRains #ChennaiFloods @user @user @user RT",
  "kind": "offer",
  "areaId": null,
  "phones": [],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T18:01"
 },
 {
  "text": "Commander Joseph can be contacted for evacuation from helicopters for ppl stuck on rooftops. 5040638513 #ChennaiFloods #ChennaiRains",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5040638513"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T19:06"
 },
 {
  "text": "@user Commander Joseph can be contacted for evacuation from helicopters for ppl stuck on rooftops. 5040638513 #ChennaiFloods",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5040638513"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T19:08"
 },
 {
  "text": "#ChennaiFloods #shelter needed for tonight.victim(siddhu) stuck@user-bus stop,(koyambedu?).phone: 5047614932",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5047614932"
  ],
  "people": 1,
  "vulnerable": [],
  "water": null,
  "household": "h35",
  "at": "2015-12-02T19:28"
 },
 {
  "text": "@user NDRF Rescue Team at Defense colony is \"Mani IAS 5046411623\"and \"Nakul 5007114334\" #ChennaiRains #ChennaiFloods",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5046411623",
   "5007114334"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T21:27"
 },
 {
  "text": "emergency fmly of 3 pple are stranded at nandanam. New-31, old-4/2, old tower blck strt, nandanam exten. Cntct no-5048542745.#ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5048542745"
  ],
  "people": 3,
  "vulnerable": [],
  "water": null,
  "household": "h37",
  "at": "2015-12-02T22:35"
 },
 {
  "text": "Contact:JOHN 5081311482 Rescue mission started at #Thoraipakkam. #ChennaiRainsHelp #ChennaiFloods #ChennaiMicro",
  "kind": "offer",
  "areaId": "thoraipakkam",
  "phones": [
   "5081311482"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-02T23:26"
 },
 {
  "text": "PLEASE HELP FOR A FAMILY IN TNAGAR #ChennaiRainsHelp #ChennaiFloods 19 2nd St Madly Road TNagar 5008536827 https://t.co/link",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5008536827"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h39",
  "at": "2015-12-02T23:57"
 },
 {
  "text": "#ChennaiFloods #ChennaiRainsHelp Helicopter Rescue 5040638513 தாம்பரம் 50134 67354 ஆலந்தூர் 50092 02761 அடையாறு 50152 61524",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5040638513",
   "5013467354",
   "5009202761",
   "5015261524"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-03T01:18"
 },
 {
  "text": "#ChennaiFloods Lost Contact with Dr Selvam past 36 hours.kindly send rescue. ph 5065813615, 04407021426 near mamcholai ekattuthangal",
  "kind": "request",
  "areaId": "ekkatuthangal",
  "phones": [
   "5065813615"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h41",
  "at": "2015-12-03T01:25"
 },
 {
  "text": "Need boat to rescue urgently AP 418, 16th East Cross, MKB Nagar, Chennai – 39, Contact: 5095782419 #ChennaiRainsHelp #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5095782419"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h42",
  "at": "2015-12-03T01:31"
 },
 {
  "text": "Helicopter Rescue 5040638513 #Tambaram 50134 67354 #Aalandur 50092 02761 #Adyar 50152 61524 #Perungudi #ChennaiFloods #ChennaiRainsHelp",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5040638513",
   "5013467354",
   "5009202761",
   "5015261524"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-03T02:00"
 },
 {
  "text": "Trained emergency rescue team with boats : 5032184900 5033353104 (emergency) #ChennaiFloods #ChennaiRainsHelp #chennairain #ChennaiVolunteer",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5032184900",
   "5033353104"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-03T02:24"
 },
 {
  "text": "HELP!!Family with 3months baby stranded at 73 Mangalambigai nagar,Mehta rd,Thoraipakam,Chennai. Opp MNM jain coll. 5037531514#Chennaifloods",
  "kind": "request",
  "areaId": "thoraipakkam",
  "phones": [
   "5037531514"
  ],
  "people": null,
  "vulnerable": [
   "infant"
  ],
  "water": null,
  "household": "h45",
  "at": "2015-12-03T02:26"
 },
 {
  "text": "#ChennaiFloods #chennairain #chennairains #ChennaiRainsHelp Any boat service in sri sai nagar,thoraipakam?Pls msg to 5074944548. 20 stranded",
  "kind": "request",
  "areaId": "thoraipakkam",
  "phones": [
   "5074944548"
  ],
  "people": 20,
  "vulnerable": [],
  "water": null,
  "household": "h46",
  "at": "2015-12-03T02:56"
 },
 {
  "text": "#ChennaiRainsHelp #ChennaiFloods Got msg:URGENT 70+ lives:K4, Bhatia Garden, Manapakkam Main road (Near MIOT hosp). Durai+915060248923.",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5060248923"
  ],
  "people": 70,
  "vulnerable": [],
  "water": null,
  "household": "h47",
  "at": "2015-12-03T03:42"
 },
 {
  "text": "@user @user Need a boat to access 20 visually challenged children 5040400724 #ChennaiFloods",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5040400724"
  ],
  "people": 20,
  "vulnerable": [
   "disabled"
  ],
  "water": null,
  "household": "h48",
  "at": "2015-12-03T04:30"
 },
 {
  "text": "Family stranded at no 64 balakrishnan st jafferkhanpet contact Senthil 5050520435 /5031521321 #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5050520435",
   "5031521321"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h21",
  "at": "2015-12-03T04:46"
 },
 {
  "text": "If you are stuck and you need a #phonerecharge please text your number and network to 5040079192 #ChennaiFloods #ChennaiRainsHelp",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5040079192"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-03T04:51"
 },
 {
  "text": "#help Kannan near to valasaravakkam need a help, his mom died he need to rescue her body No :5011354296 #ChennaiFloods #ChennaiRainsHelp",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5011354296"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h51",
  "at": "2015-12-03T04:59"
 },
 {
  "text": "#ChennaiFloods : Dr Latha M 5048136482, @user 2 people are stuck, they r in terrace, please save them by #boat. Pls help Urgent",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5048136482"
  ],
  "people": 2,
  "vulnerable": [],
  "water": "roof",
  "household": "h52",
  "at": "2015-12-03T05:14"
 },
 {
  "text": "Urgent Help need to 4 woman in this address.Cont Sangeetha 5031222633,5084531324,5062150343 #ChennaiRainsHelp #ChennaiFloods #சென்னைமழைஉதவி",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5031222633",
   "5084531324",
   "5062150343"
  ],
  "people": 4,
  "vulnerable": [],
  "water": null,
  "household": "h12",
  "at": "2015-12-03T05:29"
 },
 {
  "text": "@user Unable to contact frnds bro Bala(5090510055) residing at Arihant escapade apartment #Thoraipakkam #ChennaiFloods.pls help",
  "kind": "request",
  "areaId": "thoraipakkam",
  "phones": [
   "5090510055"
  ],
  "people": 1,
  "vulnerable": [],
  "water": null,
  "household": "h54",
  "at": "2015-12-03T05:55"
 },
 {
  "text": "A girl is struckd in #thoraipakkam.She cried..Pls help her...Sowmya- 5080341070 #Chennairains #Chennaifloods #ChennaiMicro (1)",
  "kind": "request",
  "areaId": "thoraipakkam",
  "phones": [
   "5080341070"
  ],
  "people": 1,
  "vulnerable": [],
  "water": null,
  "household": "h55",
  "at": "2015-12-03T06:03"
 },
 {
  "text": "People who are stranded in Ashok Nagar area Rescue help coordinated by Sundar - 5074124017, 5061135041 https://t.co/link",
  "kind": "offer",
  "areaId": null,
  "phones": [
   "5074124017",
   "5061135041"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-03T06:21"
 },
 {
  "text": "40 kids in Kodambakkam need food 5047449033 #ChennaiFloods #ChennaiRainsHelp @user @user @user @user",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5047449033"
  ],
  "people": 40,
  "vulnerable": [],
  "water": null,
  "household": "h57",
  "at": "2015-12-03T06:22"
 },
 {
  "text": "contact for Rescue/Assistance Ramapuram -Roshan 5059938095 ..share .. #chennairains #chennaifloods",
  "kind": "offer",
  "areaId": "ramapuram",
  "phones": [
   "5059938095"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": null,
  "at": "2015-12-03T06:31"
 },
 {
  "text": "#ChennaiFloods #ChennaiRainsHelp #ChennaiMicro **Urgent Help 4 @user fellows Arul.-5014201103. Eva-5012481106 with 300 families",
  "kind": "request",
  "areaId": null,
  "phones": [
   "5014201103",
   "5012481106"
  ],
  "people": null,
  "vulnerable": [],
  "water": null,
  "household": "h59",
  "at": "2015-12-03T06:50"
 }
];
