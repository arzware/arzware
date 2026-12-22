// Arabic versions of the small illustrations on the service pages (the English ones are in src/service-template.mjs).

export const mocksAr = {
  report: `<div class="doc" role="img" aria-label="رسم توضيحي لتقرير تشخيص">
    <div class="doc-head"><b>تقرير التشخيص</b><span class="sample-tag">نموذج</span></div>
    <div class="doc-row"><span>01 عن عملك</span><i></i></div>
    <div class="doc-row hl"><span>02 ما وجدناه</span><em>4 نتائج</em></div>
    <div class="doc-row"><span>03 مقارنتك بالمنافسين</span><em>3 منافسين</em></div>
    <div class="doc-row"><span>04 ما نوصي به</span><em>الأسرع أثراً أولاً</em></div>
    <div class="doc-row"><span>05 من ينفّذ ماذا</span><i></i></div>
    <div class="doc-row"><span>06 الخطوة التالية</span><i></i></div></div>`,
  menu: `<div class="phone" role="img" aria-label="رسم توضيحي لقائمة مقهى على الهاتف">
    <div class="top"><i>م</i>القائمة · مفتوح الآن</div>
    <div class="doc-row"><span>فلات وايت</span><em>اطلب</em></div>
    <div class="doc-row"><span>لاتيه بالهيل</span><em>اطلب</em></div>
    <div class="doc-row"><span>كرواسون بالزعتر</span><em>اطلب</em></div>
    <div class="bub note">أُرسل الطلب على واتساب</div></div>`,
  chat: `<div class="phone" role="img" aria-label="رسم توضيحي لمحادثة حجز على واتساب">
    <div class="top"><i>ع</i>عملك</div>
    <div class="bub in">مرحباً، هل لديكم طاولة لأربعة أشخاص الليلة الساعة 8؟</div>
    <div class="bub out">نعم، لدينا طاولة لأربعة عند 8:00 أو 8:30. أيهما تفضّل؟</div>
    <div class="bub in">8:30 من فضلك</div>
    <div class="bub out">تم الحجز عند 8:30. نراكم الليلة.</div>
    <div class="bub note">هل تحتاج إلى شيء آخر؟ يمكن لأحد أفراد الفريق متابعة المحادثة في أي وقت.</div></div>`,
  pipeline: `<div class="pipe" role="img" aria-label="رسم توضيحي لمراحل البيع في نظام CRM">
    <div><b>جديد</b><span class="card">استفسار من الموقع</span><span class="card">عميل محتمل من واتساب</span></div>
    <div><b>قيد التواصل</b><span class="card">أُرسل عرض السعر<small>تذكير: الخميس</small></span></div>
    <div><b>تمّت</b><span class="card">تأكّد الطلب</span></div></div>`,
  workspace: `<div class="doc" role="img" aria-label="رسم توضيحي للمساحات المشتركة والصلاحيات">
    <div class="doc-head"><b>المساحات المشتركة</b><em dir="ltr">you@yourbusiness.com</em></div>
    <div class="doc-row"><span>المبيعات</span><em>فريق المبيعات</em></div>
    <div class="doc-row"><span>المالية</span><em>المالكون فقط</em></div>
    <div class="doc-row"><span>التسويق</span><em>الجميع</em></div>
    <div class="doc-row hl"><span>قواعد الذكاء الاصطناعي</span><em>لا بيانات عملاء في الأدوات العامة</em></div></div>`,
  browser: `<div class="browser" role="img" aria-label="رسم توضيحي لموقع عمل على الحاسوب والهاتف">
    <div class="bar"><span dir="ltr">yourbusiness.com</span></div>
    <div class="page"><b>خبز طازج كل صباح.</b><span class="line"></span><span class="line short"></span><span class="pill">احجز طاولة</span></div></div>`,
  receipt: `<div class="doc receipt" role="img" aria-label="رسم توضيحي لتقرير مبيعات من نظام نقاط البيع">
    <div class="doc-head"><b>مبيعات اليوم</b><em>تقرير</em></div>
    <div class="doc-row"><span>الأكثر مبيعاً</span><em>فلات وايت</em></div>
    <div class="doc-row"><span>أكثر الساعات ازدحاماً</span><em>8–9 صباحاً</em></div>
    <div class="doc-row hl"><span>مخزون منخفض</span><em>حليب الشوفان</em></div>
    <div class="doc-row"><span>بطاقة / نقداً</span><em>موزّعة في التقرير</em></div></div>`,
  care: `<div class="doc" role="img" aria-label="رسم توضيحي لملخّص العناية الشهري">
    <div class="doc-head"><b>ملخّص العناية الشهري</b><em>هذا الشهر</em></div>
    <div class="doc-row"><span>فحص النسخ الاحتياطية</span><em>تمّ</em></div>
    <div class="doc-row"><span>تحديثات الحماية</span><em>تمّ</em></div>
    <div class="doc-row"><span>تعديل ساعات العمل</span><em>تمّ</em></div>
    <div class="doc-row hl"><span>يستحق الإصلاح لاحقاً</span><em>صور القائمة بطيئة</em></div></div>`,
  spec: `<div class="doc" role="img" aria-label="رسم توضيحي لنطاق عمل مكتوب">
    <div class="doc-head"><b>نطاق عمل مكتوب</b><em>قبل بدء العمل</em></div>
    <div class="doc-row"><span>ما الذي نبنيه</span><i></i></div>
    <div class="doc-row"><span>ما الذي نتركه، ولماذا</span><i></i></div>
    <div class="doc-row"><span>من يملك الشيفرة</span><em>أنت</em></div>
    <div class="doc-row hl"><span>سعر ثابت</span><em>متفق عليه كتابةً</em></div></div>`,
};
