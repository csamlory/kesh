// Arabic: the screens are written in English, and their text is translated as it appears on the page.
const LANG = ['ar', 'fr', 'es', 'de', 'it', 'tr'].includes(localStorage.getItem('kesh.lang')) ? localStorage.getItem('kesh.lang') : 'en';
// "Home" is both the first tab and the default pocket.
let HOME_POCKET = 'البيت';
const AR = {
// navigation and headers
'Home':'الرئيسية','Count':'العد','Debts':'الديون','Goals':'الأهداف','Insights':'الإحصاءات','Settings':'الإعدادات','Back':'رجوع','My cash account':'حسابي النقدي','Good morning':'صباح الخير','Good afternoon':'مساء الخير','Good evening':'مساء الخير','Your profile':'ملفك الشخصي','Hide or show amounts':'إخفاء أو إظهار المبالغ',
// setup and home
'Set up your cash':'جهّز أموالك','Enter the cash you have today.':'أدخل المبلغ الذي معك اليوم.','In my wallet (DA)':'في محفظتي (دج)','At home (DA)':'في البيت (دج)','Get started':'ابدأ','Restore a backup':'استرجاع نسخة احتياطية','Sign in to an account':'تسجيل الدخول إلى حساب',
'TOTAL BALANCE':'الرصيد الكلي','Add money':'إضافة مال','Spend':'صرف','Move':'تحويل','POCKET':'جيب','Wallet':'المحفظة','+ New pocket':'+ جيب جديد','RECENT TRANSACTIONS':'آخر العمليات','See all':'عرض الكل','No activity yet.':'لا توجد عمليات بعد.','Today':'اليوم','Yesterday':'أمس','Safe to spend today':'المتاح للصرف اليوم',"After goals and this month's bills, spread over the days left.":'بعد الأهداف وفواتير الشهر، موزعاً على الأيام الباقية.','Tools':'الأدوات','Edit quick expenses':'تعديل المصاريف السريعة','+ Quick expense buttons':'+ أزرار مصاريف سريعة',
// transactions
'All transactions':'كل العمليات','Edit transaction':'تعديل العملية','Add expense':'إضافة مصروف','Expense':'مصروف','Income':'دخل','Amount (DA)':'المبلغ (دج)','Category':'الفئة','Pocket':'الجيب','Save':'حفظ','Tap again to delete':'اضغط مجدداً للحذف','Delete transaction':'حذف العملية','Note (optional)':'ملاحظة (اختياري)','Note':'ملاحظة','Date':'التاريخ','Repeat this today':'كررها اليوم','Added again':'أضيفت مرة أخرى','Search':'بحث','All months':'كل الأشهر','All categories':'كل الفئات','All pockets':'كل الجيوب','Enter an amount':'أدخل المبلغ',
'Food':'طعام','Transport':'نقل','Bills':'فواتير','Shopping':'تسوق','Fun':'ترفيه','Other':'أخرى','Salary':'راتب','Gift':'هدية','Debt':'دين','Adjustment':'تسوية','Cash count adjustment':'تسوية عد النقود',
// move, count, pockets
'Move money':'تحويل الأموال','From':'من','To':'إلى','Choose two different pockets':'اختر جيبين مختلفين','Money moved':'تم التحويل','Cash counter':'عداد النقود','Counted':'المعدود','Matches the recorded balance':'مطابق للرصيد المسجل','Remove one':'إنقاص','Add one':'زيادة','Count your cash first':'عدّ نقودك أولاً','Move money from here':'حوّل من هذا الجيب','Activity':'النشاط','Delete empty pocket':'حذف الجيب الفارغ','New pocket':'جيب جديد','Pocket name':'اسم الجيب','Starting amount (DA)':'المبلغ الأولي (دج)','Create pocket':'إنشاء الجيب','Enter a name':'أدخل اسماً','That name is taken':'هذا الاسم مستعمل','Rename pocket':'إعادة تسمية الجيب','Save name':'حفظ الاسم','Renamed':'تمت التسمية',
// debts
'New debt':'دين جديد','Owed to me':'لي عند الناس','I owe':'عليّ','Owes me':'مدين لي','Settle':'تسوية','Settle in full':'تسديد كامل','Tap to confirm':'اضغط للتأكيد','Settle with pocket':'التسديد من جيب','Payments use this pocket':'الدفعات من هذا الجيب','No debts.':'لا ديون.','Cash moved now':'المال انتقل الآن','Record only':'تسجيل فقط','Person':'الشخص','Add debt':'إضافة الدين','Cancel':'إلغاء','Due date (optional)':'تاريخ الاستحقاق (اختياري)','Part payment':'دفعة جزئية','Pay':'دفع','That is more than what is left':'المبلغ أكبر من الباقي','Debt fully paid':'تم تسديد الدين','Enter a name and an amount':'أدخل اسماً ومبلغاً',
// goals
'Savings goals':'أهداف الادخار','New goal':'هدف جديد','Edit goal':'تعديل الهدف','Goal name':'اسم الهدف','Target amount (DA)':'المبلغ المطلوب (دج)','Icon':'الأيقونة','Save changes':'حفظ التغييرات','Create goal':'إنشاء الهدف','No goals yet.':'لا أهداف بعد.','Amount to save':'مبلغ للادخار','Completed ✓':'اكتمل ✓','Edit':'تعديل','Delete':'حذف','Deadline (optional)':'الموعد النهائي (اختياري)','Release saved money':'تحرير المال المدخر','Money is free to spend again':'صار المال متاحاً للصرف','Enter a name and a target':'أدخل اسماً ومبلغاً','Not enough free cash':'لا يوجد مال متاح كافٍ','Goal reached!':'تحقق الهدف!','You saved the full amount for':'ادخرت المبلغ كاملاً من أجل','Done, remove goal':'تم، احذف الهدف','Keep it in the list':'أبقه في القائمة',
// insights and budgets
'Spent':'المصروف','Where it went':'أين ذهب المال','No expenses this month.':'لا مصاريف هذا الشهر.','BUDGETS':'الميزانيات','THIS MONTH':'هذا الشهر','Daily average':'المعدل اليومي','Last month spent':'مصروف الشهر الماضي','Change':'التغير','Savings rate':'نسبة الادخار','No budgets set.':'لم تحدد ميزانية.','Monthly budgets':'الميزانيات الشهرية','No limit':'بلا حد','Save budgets':'حفظ الميزانيات','Budgets saved':'حفظت الميزانيات',"Share this month's summary":'مشاركة ملخص الشهر',
// recurring
'Recurring':'المتكررة','Recurring items':'العمليات المتكررة','New recurring item':'عملية متكررة جديدة','Nothing recurring yet.':'لا شيء متكرر بعد.','Name (rent, salary...)':'الاسم (كراء، راتب...)','Day of the month (1-31)':'يوم الشهر (1-31)','Enter a name, an amount and a day':'أدخل الاسم والمبلغ واليوم','Bills and subscriptions':'الفواتير والاشتراكات',
// settings, pin, backup
'PIN lock':'قفل الرمز السري','New 4-digit PIN':'رمز جديد من 4 أرقام','Change PIN':'تغيير الرمز','Turn on PIN':'تفعيل الرمز','Turn PIN off':'إيقاف الرمز','If you forget the PIN, you must clear the app data, which erases everything on this phone.':'إذا نسيت الرمز فعليك مسح بيانات التطبيق، وهذا يحذف كل ما في الهاتف.','Fingerprint unlock: On':'فتح بالبصمة: مفعل','Fingerprint unlock: Off':'فتح بالبصمة: متوقف','Use fingerprint':'استعمل البصمة','Use PIN':'استعمل الرمز','Enter PIN':'أدخل الرمز','Wrong PIN':'رمز خاطئ','The PIN must be 4 digits':'الرمز 4 أرقام','PIN lock is on':'تم تفعيل القفل','PIN lock is off':'تم إيقاف القفل',
'Account and cloud backup':'الحساب والتخزين السحابي','Backup file':'ملف النسخ الاحتياطي','Save a backup':'حفظ نسخة احتياطية','Choose Downloads or Google Drive to keep the file.':'اختر التنزيلات أو Google Drive لحفظ الملف.','Save backup file':'حفظ الملف','Restore':'استرجاع','Choose backup file':'اختيار ملف النسخة','Replace all data with this file':'استبدل كل البيانات بهذا الملف','Backup saved':'حفظت النسخة','Could not save the file':'تعذر حفظ الملف','This is not a Kesh backup':'هذا ليس ملف Kesh','Backup restored':'تم الاسترجاع',
'Security':'الأمان','PIN is on':'القفل مفعل','PIN is off':'القفل متوقف','Appearance and language':'المظهر واللغة','Notifications and updates':'الإشعارات والتحديثات','Theme':'السمة','For debts and bills that are due':'للديون والفواتير المستحقة','Open after updating':'الفتح بعد التحديث','Needs the display over other apps permission':'يحتاج إذن الظهور فوق التطبيقات','Check for updates':'البحث عن تحديث','Notifications':'الإشعارات','Reminders':'التذكيرات','A notification the day before and on the day a debt or bill is due.':'إشعار قبل يوم من موعد الدين أو الفاتورة ويوم الموعد.','Reminders: On':'التذكيرات: مفعلة','Reminders: Off':'التذكيرات: متوقفة','Due tomorrow':'يستحق غداً','Due today':'يستحق اليوم',
// profile and accounts
'Edit profile':'تعديل الملف الشخصي','Change photo':'تغيير الصورة','Add a photo':'أضف صورة','Remove photo':'حذف الصورة','Name':'الاسم','Your name':'اسمك','Username':'اسم المستخدم','username':'username','Profile saved':'حفظ الملف الشخصي','Create your profile':'أنشئ ملفك الشخصي','People use your username to send you shared loans.':'يستعمل الناس اسم المستخدم لإرسال القروض المشتركة إليك.','Continue':'متابعة','Sign out':'تسجيل الخروج','Enter your name':'أدخل اسمك','Username: 3-20 letters, numbers, _ or .':'اسم المستخدم: 3 إلى 20 حرفاً لاتينياً أو رقماً أو _ أو .','Enter your name and a username of 3-20 characters':'أدخل اسمك واسم مستخدم من 3 إلى 20 حرفاً','Username saved. Shared loans need the database rules.':'حفظ الاسم. القروض المشتركة تحتاج قواعد قاعدة البيانات.','Could not read that picture. Try another one.':'تعذرت قراءة الصورة، جرب غيرها.',
'Account':'الحساب','Sign in':'تسجيل الدخول','Welcome to Kesh':'أهلاً بك في Kesh','Sign in to keep a cloud backup of your cash.':'سجل الدخول لحفظ أموالك في السحابة.','Continue with Google':'المتابعة عبر Google','Continue with GitHub':'المتابعة عبر GitHub','or use your email':'أو عبر بريدك','Email':'البريد الإلكتروني','Password':'كلمة السر','Create account':'إنشاء حساب','Forgot password?':'نسيت كلمة السر؟','Continue without an account':'المتابعة دون حساب','You are not signed in.':'لم تسجل الدخول.','Signed in':'تم تسجيل الدخول','Signed out. Data stays on this phone.':'تم الخروج. بياناتك باقية في الهاتف.','Signed in account':'حساب مسجل','Check your email':'تفقد بريدك','Enter your email first':'أدخل بريدك أولاً','Enter an email and a password of 6+ characters':'أدخل البريد وكلمة سر من 6 أحرف على الأقل','That email already has an account':'هذا البريد له حساب','Wrong email or password':'البريد أو كلمة السر خطأ','Check the email address':'تأكد من البريد','Enter a password':'أدخل كلمة السر','No internet connection':'لا يوجد اتصال بالإنترنت','This email already uses another sign-in method':'هذا البريد مسجل بطريقة دخول أخرى','Accounts are not set up in this version yet.':'الحسابات غير مفعلة في هذه النسخة.','Available in the Android app':'متاح في تطبيق أندرويد',
'Automatic cloud sync is on.':'المزامنة التلقائية مفعلة.','Upload this phone to cloud':'ارفع بيانات الهاتف','Tap again to replace the cloud copy':'اضغط مجدداً لاستبدال نسخة السحابة','Download cloud copy':'تنزيل نسخة السحابة','Tap again to replace this phone':'اضغط مجدداً لاستبدال بيانات الهاتف','No cloud backup yet':'لا توجد نسخة سحابية بعد','Uploaded':'تم الرفع','Cloud copy changed. Open Account to choose.':'تغيرت نسخة السحابة. افتح الحساب واختر.','Cloud: choose which copy to keep':'السحابة: اختر النسخة التي تبقيها','Cloud: saving...':'السحابة: جارٍ الحفظ...','Cloud: everything is backed up':'السحابة: كل شيء محفوظ','Cloud: waiting for internet':'السحابة: بانتظار الإنترنت',
'Sign-in and security':'الدخول والأمان','Email is verified':'البريد مؤكد','Email is not verified':'البريد غير مؤكد','Send verification email':'أرسل رسالة التأكيد','New email':'بريد جديد','Change email':'تغيير البريد','New password':'كلمة سر جديدة','Change password':'تغيير كلمة السر','Delete account':'حذف الحساب','Removes your account, username and cloud backup. Data on this phone stays.':'يحذف الحساب واسم المستخدم والنسخة السحابية. بيانات الهاتف تبقى.','Delete my account':'احذف حسابي','Tap again to delete forever':'اضغط مجدداً للحذف النهائي','Account deleted':'تم حذف الحساب','Password changed':'تغيرت كلمة السر','Choose a stronger password':'اختر كلمة سر أقوى','The password needs 6+ characters':'كلمة السر 6 أحرف على الأقل','Open the link sent to the new email, then sign in again':'افتح الرابط في البريد الجديد ثم سجل الدخول مجدداً','For your safety, sign out, sign in again, then retry':'لأمانك: اخرج وسجل الدخول ثم أعد المحاولة',
// shared loans
'Shared loans':'القروض المشتركة','Shared loans with Kesh users':'قروض مشتركة مع مستخدمي Kesh','Sign in to share loans with other Kesh users.':'سجل الدخول لمشاركة القروض مع مستخدمي Kesh.','Pick a username so people can find you.':'اختر اسم مستخدم ليجدك الناس.','Choose a username':'اختر اسم مستخدم','New shared loan':'قرض مشترك جديد','Refresh':'تحديث','No shared loans yet.':'لا قروض مشتركة بعد.','Pocket used for payments':'جيب الدفعات','I lent':'أقرضت','I borrowed':'اقترضت','Their username':'اسم المستخدم للطرف الآخر','They have to accept it before it counts.':'لا يحتسب حتى يقبله.','Send request':'إرسال الطلب','Owes you':'مدين لك','You owe':'عليك','Waiting for your answer':'بانتظار ردك','Waiting for their answer':'بانتظار رده','Rejected':'مرفوض','Accepted':'مقبول','Fully paid':'مسدد كاملاً','Accept':'قبول','Reject':'رفض','Amount you received':'المبلغ الذي استلمته','Record payment':'تسجيل الدفعة','Send a reminder':'إرسال تذكير','Remove':'إزالة','Tap again to remove':'اضغط مجدداً للإزالة','Request sent':'أرسل الطلب','Balance updated':'تحدث الرصيد','That is your own username':'هذا اسم المستخدم الخاص بك','Enter their username and an amount':'أدخل اسم المستخدم والمبلغ','You have a new loan request':'لديك طلب قرض جديد','Shared loans are not switched on in the database yet.':'القروض المشتركة غير مفعلة في قاعدة البيانات بعد.',
// tools
'Net worth':'صافي الثروة','NET WORTH':'صافي الثروة','Calculators':'الحاسبات','Split a bill':'تقسيم فاتورة','Budgets':'الميزانيات','Export to Excel (CSV)':'تصدير إلى Excel (CSV)','Export':'تصدير','The file opens in Excel or Google Sheets.':'يفتح الملف في Excel أو Google Sheets.','Save CSV file':'حفظ ملف CSV','Cash in pockets':'النقد في الجيوب','Other assets':'ممتلكات أخرى','Add an asset':'أضف ممتلكاً','Name (car, gold, bank account...)':'الاسم (سيارة، ذهب، حساب بنكي...)','Estimated value (DA)':'القيمة التقديرية (دج)','Add':'إضافة','Enter a name and a value':'أدخل اسماً وقيمة',
'Loan':'قرض','Savings':'ادخار','Hourly pay':'أجر الساعة','Loan amount':'مبلغ القرض','Yearly interest %':'الفائدة السنوية %','Months':'الأشهر','Saved each month':'الادخار الشهري','Yearly return % (0 if none)':'العائد السنوي % (0 إن لم يوجد)','Monthly income':'الدخل الشهري','Pay per hour':'أجر الساعة الواحدة','Hours per week':'ساعات الأسبوع','Monthly payment':'القسط الشهري','Total paid':'مجموع المدفوع','Interest':'الفائدة','You will have':'سيصبح لديك','You put in':'ما وضعته','Needs (50%)':'الضروريات (50%)','Wants (30%)':'الكماليات (30%)','Savings (20%)':'الادخار (20%)','Per month':'في الشهر','Per year':'في السنة','Fill in the fields to see the result.':'املأ الخانات لترى النتيجة.',
'Bill total (DA)':'مجموع الفاتورة (دج)','Friends, separated by commas':'الأصدقاء، تفصل بينهم فواصل','You paid the whole bill. It is split equally between you and your friends, and each share is added as a debt owed to you. This does not change your balance, so record the bill itself with Spend.':'أنت دفعت الفاتورة كاملة. تقسم بالتساوي بينك وبين أصدقائك وتسجل حصة كل واحد ديناً لك. لا يتغير رصيدك، فسجل الفاتورة نفسها من "صرف".','Split':'قسّم','Enter the total and at least one friend':'أدخل المجموع وصديقاً على الأقل',
'Quick expenses':'المصاريف السريعة','New button':'زر جديد','Name (coffee, bus...)':'الاسم (قهوة، حافلة...)','Add button':'إضافة الزر','Eight buttons at most':'8 أزرار كحد أقصى',
'Savings circles':'دوائر الادخار (دارت)','New circle':'دارت جديدة','Circle completed ✓':'اكتملت الدارت ✓','Next round':'الدور التالي','No circles yet.':'لا توجد دارت بعد.','This tracks who paid. It does not move money in your pockets.':'هذا لمتابعة من دفع فقط، ولا يحرك المال في جيوبك.','Circle name':'اسم الدارت','Each person pays (DA)':'حصة كل شخص (دج)','Members in order of receiving':'الأعضاء حسب ترتيب الاستلام','Members in order of receiving, separated by commas':'الأعضاء حسب ترتيب الاستلام، تفصل بينهم فواصل','Create circle':'إنشاء','Enter a name, an amount and at least two members':'أدخل الاسم والمبلغ وعضوين على الأقل','Not everyone has paid yet':'لم يدفع الجميع بعد','Receives now:':'يستلم الآن:',
'Currencies':'العملات','Rate in DA':'السعر بالدينار','Save rate':'حفظ السعر','Convert':'تحويل','Amount to convert':'المبلغ للتحويل','Amount held':'المبلغ المملوك','Rates are the ones you type. Holdings count towards your net worth.':'الأسعار هي التي تكتبها أنت. ما تملكه يدخل في صافي ثروتك.','Enter a rate':'أدخل السعر','Rate saved':'حفظ السعر','Monthly report (PDF)':'تقرير شهري (PDF)',
// updates
'Parallel market':'السوق الموازية','Official rate':'السعر الرسمي','Refresh rates':'تحديث الأسعار','Rates updated':'تحدثت الأسعار','Could not update the rates':'تعذر تحديث الأسعار','No rate yet. Connect to the internet.':'لا يوجد سعر بعد. اتصل بالإنترنت.','Back to the default rate':'العودة للسعر الافتراضي','Default rates are estimates from December 2026. Check the market and edit them.':'الأسعار الافتراضية تقديرية من ديسمبر 2026. تأكد من السوق وعدّلها.','Holdings count towards your net worth.':'ما تملكه يدخل في صافي ثروتك.',
'Algerian dinar':'دينار جزائري','Euro':'يورو','US dollar':'دولار أمريكي','British pound':'جنيه إسترليني','Saudi riyal':'ريال سعودي',
'Reopen after updating':'فتح التطبيق بعد التحديث','Android asks for the permission to display over other apps before an app may open itself.':'يشترط أندرويد إذن الظهور فوق التطبيقات حتى يفتح التطبيق نفسه.','Automatic reopening: On':'الفتح التلقائي: مفعل','Turn on automatic reopening':'تفعيل الفتح التلقائي',
'My categories':'فئاتي','New category':'فئة جديدة','Category name':'اسم الفئة','Add category':'إضافة الفئة','New':'جديدة','New transaction':'عملية جديدة','Receipt':'الوصل','Take a photo':'التقط صورة','From gallery':'من المعرض','The photo is on the phone that took it':'الصورة على الهاتف الذي التقطها',
'Expected balance at the end of the month':'الرصيد المتوقع آخر الشهر',"Based on this month's daily spending and your recurring items.":'حسب صرفك اليومي هذا الشهر وعملياتك المتكررة.','Last 6 months':'آخر 6 أشهر','COMPARED WITH LAST MONTH':'مقارنة بالشهر الماضي',
'Pockets':'الجيوب','This month':'هذا الشهر','Closest goal':'أقرب هدف','Recent transactions':'آخر العمليات','Customise this screen':'خصص هذه الشاشة','Home screen':'الشاشة الرئيسية','Choose what appears on the home screen.':'اختر ما يظهر في الشاشة الرئيسية.',
'Appearance':'المظهر','Dark':'داكن','Light':'فاتح','Tap to open':'اضغط للفتح',
'Next':'التالي','Edit amount':'تعديل المبلغ','What was it for?':'على ماذا صرفته؟','Where did it come from?':'من أين جاءك؟','Describe it (optional)':'اكتب وش هو (اختياري)','Paid from':'صرفته من','Received in':'دخل إلى','When':'متى','Photo of receipt':'صورة الوصل','Choose a currency':'اختر العملة',
'Choose a pocket':'اختر الجيب','Max':'الكل','Delete digit':'مسح رقم','Open Kesh automatically after installing':'فتح Kesh تلقائياً بعد التثبيت',
'KESH UPDATE':'تحديث KESH','Update now':'حدّث الآن','Later':'لاحقاً','Keep Kesh open until it finishes.':'أبق التطبيق مفتوحاً حتى ينتهي.','Almost there':'أوشكنا','Tap Install when Android asks you.':'اضغط تثبيت عندما يطلب أندرويد.','You are up to date':'تطبيقك محدث','Open Kesh':'افتح Kesh','Download stopped':'توقف التنزيل','Check your internet connection and try again.':'تأكد من الإنترنت وأعد المحاولة.','Try again':'أعد المحاولة','Back to Kesh':'العودة',"WHAT'S NEW":'الجديد','Download':'تنزيل','Install':'تثبيت','Done':'تم','Update':'تحديث','You have the latest version':'لديك أحدث نسخة','Could not check for updates':'تعذر البحث عن تحديث'
};
const MONTHS = { January:'جانفي', February:'فيفري', March:'مارس', April:'أفريل', May:'ماي', June:'جوان', July:'جويلية', August:'أوت', September:'سبتمبر', October:'أكتوبر', November:'نوفمبر', December:'ديسمبر',
  Jan:'جانفي', Feb:'فيفري', Mar:'مارس', Apr:'أفريل', Jun:'جوان', Jul:'جويلية', Aug:'أوت', Sept:'سبتمبر', Sep:'سبتمبر', Oct:'أكتوبر', Nov:'نوفمبر', Dec:'ديسمبر',
  Mon:'الاثنين', Tue:'الثلاثاء', Wed:'الأربعاء', Thu:'الخميس', Fri:'الجمعة', Sat:'السبت', Sun:'الأحد' };
const PATTERNS = [
  [/^Free to spend: (.+)$/, 'المتاح: $1'], [/^(.+) left$/, 'باقي $1'], [/^(.+) of (.+) paid(.*)$/, 'دُفع $1 من $2$3'], [/^(.+) of (.+)$/, '$1 من $2'],
  [/^Due (\d.+)$/, 'يستحق $1'], [/^Overdue since (.+)$/, 'متأخر منذ $1'], [/^Deadline passed: (.+)$/, 'فات الموعد: $1'], [/^By (.+): save (.+) a month$/, 'قبل $1: ادخر $2 شهرياً'],
  [/^Owes me (.+)$/, 'مدين لي $1'], [/^I owe (.+)$/, 'عليّ $1'], [/^Lent to (.+)$/, 'أقرضت $1'], [/^Borrowed from (.+)$/, 'اقترضت من $1'], [/^Repaid by (.+)$/, 'سدد $1'], [/^Paid back (.+)$/, 'سددت لـ $1'],
  [/^Shared loan with (.+)$/, 'قرض مشترك مع $1'], [/^(.+) debt\(s\) due soon or overdue$/, '$1 ديون قريبة أو متأخرة'], [/^(.+) loan request\(s\) for you$/, '$1 طلبات قرض لك'],
  [/^Shared loans with Kesh users \((.+) new\)$/, 'قروض مشتركة مع مستخدمي Kesh ($1 جديدة)'], [/^Every month on day (.+)$/, 'كل شهر يوم $1'], [/^next (.+)$/, 'القادم $1'],
  [/^(.+) result\(s\)$/, '$1 نتيجة'], [/^net (.+)$/, 'الصافي $1'], [/^(.+) transactions$/, '$1 عملية'], [/^Round (.+) of (.+)$/, 'الدور $1 من $2'], [/^Tap a name when they pay (.+)$/, 'اضغط على الاسم عندما يدفع $1'],
  [/^(.+) more than recorded$/, 'أكثر من المسجل بـ $1'], [/^(.+) less than recorded$/, 'أقل من المسجل بـ $1'], [/^Update (.+) balance$/, (m) => 'تحديث رصيد ' + (m[1] === 'Home' ? HOME_POCKET : tr(m[1]))], [/^(.+) (\d+)%$/, (m) => `${tr(m[1])} ${m[2]}%`],
  [/^(.+) budget exceeded by (.+)$/, (m) => `تجاوزت ميزانية ${tr(m[1])} بـ ${tr(m[2])}`], [/^(.+): (.+) left this month$/, (m) => `${tr(m[1])}: باقي ${tr(m[2])} هذا الشهر`],
  [/^(.+) is waiting: not enough cash$/, '$1 ينتظر: لا يوجد مال كافٍ'], [/^(.+) recurring item\(s\) added$/, 'أضيفت $1 عمليات متكررة'], [/^Not enough cash in (.+)$/, (m) => 'لا يوجد مال كافٍ في ' + tr(m[1])],
  [/^Add (.+) to my pocket$/, 'أضف $1 إلى جيبي'], [/^Take (.+) from my pocket$/, 'اسحب $1 من جيبي'], [/^Activate (.+)$/, 'فعّل $1'], [/^Your username: (.+)$/, 'اسم المستخدم: $1'],
  [/^People can now send loans to (.+)$/, 'يمكن للناس الآن إرسال القروض إلى $1'], [/^No user called (.+)$/, 'لا يوجد مستخدم باسم $1'], [/^(.+) is taken\. Change your username\.$/, '$1 مستعمل، اختر اسماً آخر.'],
  [/^(.+) each$/, '$1 لكل شخص'], [/^Signed in as (.+)$/, 'مسجل باسم $1'], [/^Signed in with (.+)$/, (m) => 'الدخول عبر ' + tr(m[1])], [/^Email and password$/, 'البريد وكلمة السر'], [/^Last sync: (.+)$/, 'آخر مزامنة: $1'],
  [/^Update available · version (.+)$/, 'تحديث متوفر · النسخة $1'], [/^Check for updates · version (.+)$/, 'البحث عن تحديث · النسخة $1'], [/^Version (.+) is here$/, 'النسخة $1 وصلت'],
  [/^You are on (.+)\. Your data stays on your phone\.$/, 'نسختك $1. بياناتك تبقى في هاتفك.'], [/^Kesh (.+) is ready to use\.$/, 'Kesh $1 جاهز.'], [/^Current balance: (.+)$/, 'رصيدك الحالي: $1'], [/^Your rate: 1 (.+) in DA$/, 'سعرك: 1 $1 بالدينار'], [/^Updated (.+)$/, (m) => 'آخر تحديث ' + tr(m[1])], [/^Money you hold in (.+)$/, 'ما تملكه بعملة $1'],
  [/^of (.+)$/, 'من $1'], [/^Day (.+)$/, 'يوم $1'], [/^Save as PDF \((.+)\)$/, 'حفظ PDF ($1)'], [/^Free until (.+)$/, 'مجاني حتى $1']
];
function tr(text) {
  if (LANG === 'en') return text;
  const s = String(text).replace(/\s+/g, ' ').trim();
  if (!s) return text;
  let out = AR[s];
  if (out === undefined) {
    if (s.includes(' · ')) out = s.split(' · ').map(tr).join(' · ');
    else {
      for (const [re, to] of PATTERNS) {
        const m = s.match(re);
        if (m) { out = typeof to === 'function' ? to(m) : s.replace(re, to); break; }
      }
      if (out === undefined) out = s;
    }
    if (LANG === 'ar') out = out.replace(/(\d[\d,.]*|•+) ?DA\b/g, '$1 دج').replace(/^DA$/, 'دج').replace(/›/g, '‹');
    out = out.replace(/\b(\d{1,2} )?(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b(?= \d|,|$| ·|:)/g, (m, d, month) => (d || '') + MONTHS[month])
      .replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b,?/, (m, day) => MONTHS[day] + (LANG === 'ar' ? '،' : ','));
  }
  return String(text).replace(String(text).trim(), () => out);
}
if (LANG !== 'en') {
  if (LANG === 'ar') document.documentElement.dir = 'rtl';
  document.documentElement.lang = LANG;
  const node = (n) => {
    const parent = n.parentElement;
    if (!parent || parent.closest('textarea, script, style')) return;
    const next = n.nodeValue.trim() === 'Home' && !parent.closest('nav') ? HOME_POCKET : tr(n.nodeValue);
    // A left-to-right mark keeps the @ in front of usernames.
    const shown = /^\s*@/.test(next) ? '\u200E' + next.trim() : next;
    if (shown !== n.nodeValue) n.nodeValue = shown;
  };
  const element = (el) => ['placeholder', 'aria-label'].forEach((a) => {
    const v = el.getAttribute(a);
    if (v && AR[v] && AR[v] !== v) el.setAttribute(a, AR[v]);
  });
  const walk = (root) => {
    if (root.nodeType === 3) return node(root);
    if (root.nodeType !== 1) return;
    element(root);
    root.querySelectorAll('[placeholder], [aria-label]').forEach(element);
    const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = texts.nextNode(); n; n = texts.nextNode()) node(n);
  };
  new MutationObserver((changes) => changes.forEach((c) => {
    if (c.type === 'characterData') node(c.target);
    else if (c.type === 'attributes') element(c.target);
    else c.addedNodes.forEach(walk);
  })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] });
}
