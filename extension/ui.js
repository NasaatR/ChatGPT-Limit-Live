/* Shared visual language for the floating widget and the toolbar popup. */
(()=>{
'use strict';
const C=globalThis.LimitLiveCore;
let ru=false,language='en';
function words(ru){
const t=ru?{title:'Лимиты',scope:C.POOL,remaining:'осталось',weekly:'Неделя',fiveHour:'5 часов',unknown:'Период не указан',window:'Период',reset:'Сброс',awaiting:'Ожидаем сброс',settings:'Настройки',collapse:'Свернуть',hide:'Скрыть · оставить процент на иконке',expand:'Развернуть',drag:'Перетаскивай за любую свободную часть. Стрелки — переместить, Home — в угол.',theme:'Тема',system:'Авто',light:'Светлая',dark:'Тёмная',size:'Размер панели',small:'Компактный',normal:'Обычный',large:'Крупный',position:'Угол по умолчанию',right:'Справа',left:'Слева',interval:'Обновление',sec:'сек.',appearance:'Оформление',panel:'Круг',compact:'Строка',display:'На странице',restore:'Сбросить оформление',dock:'Вернуть в угол',stale:'Данные устарели',checked:'Проверено',loading:'Получаем лимиты…',switching:'Проверяем аккаунт…',signedOut:'Войди в ChatGPT',forbidden:'Нет доступа к статистике',limited:'Сервер просит подождать',unsupported:'Формат статистики изменился',identity:'Не определён аккаунт',offline:'Нет связи со статистикой',open:'Открыть ChatGPT',noTab:'Открой ChatGPT, чтобы получать лимиты.',pin:'Закрепи расширение через меню пазла Chrome — процент будет виден сверху.',note:'Обычный Chat / Instant не расходует общий лимит.',additional:'Другие лимиты',days:'д',hours:'ч',minutes:'м',notSaved:'Не удалось сохранить настройки',source:'Последняя выбранная вкладка ChatGPT',empty:'Нет данных',update:'Обнови вкладку ChatGPT'}:{title:'Allowance',scope:C.POOL,remaining:'remaining',weekly:'Weekly',fiveHour:'5 hours',unknown:'Window unspecified',window:'Window',reset:'Resets',awaiting:'Awaiting reset',settings:'Settings',collapse:'Collapse',hide:'Hide · keep percentage on toolbar',expand:'Expand',drag:'Drag any free part. Arrow keys to move, Home to dock.',theme:'Theme',system:'Auto',light:'Light',dark:'Dark',size:'Panel size',small:'Compact',normal:'Standard',large:'Large',position:'Default corner',right:'Right',left:'Left',interval:'Refresh',sec:'sec.',appearance:'Appearance',panel:'Circle',compact:'Pill',display:'On the page',restore:'Reset appearance',dock:'Dock to corner',stale:'Last known data',checked:'Checked',loading:'Fetching allowance…',switching:'Checking account…',signedOut:'Sign in to ChatGPT',forbidden:'Usage access denied',limited:'Server asked us to wait',unsupported:'Usage format changed',identity:'Account unavailable',offline:'Usage service unavailable',open:'Open ChatGPT',noTab:'Open ChatGPT to receive usage updates.',pin:'Pin this extension in Chrome’s puzzle menu to keep the percentage visible.',note:'Plain Chat / Instant doesn’t use this shared pool.',additional:'Other limits',days:'d',hours:'h',minutes:'m',notSaved:'Could not save preferences',source:'Last selected ChatGPT tab',empty:'No data',update:'Reload the ChatGPT tab'};
Object.assign(t,ru?{circleSize:'Размер круга',colors:'Цвета',geometry:'Круг и цифры',behavior:'Поведение',ringWidth:'Толщина дуги',numberScale:'Размер цифр',fontWeight:'Насыщенность цифр',decimals:'Знаков после запятой',roundCaps:'Закруглять дугу',track:'Показывать дорожку',shadow:'Мягкая тень',adaptiveColors:'Выделять низкий остаток',tooltip:'Подсказка при наведении',tooltipDelay:'Задержка подсказки',backgroundOpacity:'Непрозрачность фона',resetColors:'Сбросить цвета',invalidColor:'Введи цвет в формате #RRGGBB',invalidValue:'Проверь число и допустимый диапазон',lowContrast:'У текста низкий контраст с фоном. Можно изменить цвета или сбросить их.',percentColor:'Процент',ringColor:'Дуга',backgroundColor:'Фон круга',pillColor:'Фон плашки',pillTextColor:'Текст плашки',tooltipColor:'Фон подсказки',tooltipTextColor:'Текст подсказки',tooltipBorderColor:'Обводка подсказки',trackColor:'Цвет дорожки',warningColor:'Остаток ≤30%',criticalColor:'Остаток ≤10%',presets:'Готовые цвета',milliseconds:'мс',tipHint:'Период и время сброса — при наведении'}:{circleSize:'Circle size',colors:'Colors',geometry:'Circle and numbers',behavior:'Behavior',ringWidth:'Arc width',numberScale:'Number size',fontWeight:'Number weight',decimals:'Decimal places',roundCaps:'Round arc ends',track:'Show track',shadow:'Soft shadow',adaptiveColors:'Highlight low allowance',tooltip:'Hover details',tooltipDelay:'Tooltip delay',backgroundOpacity:'Background opacity',resetColors:'Reset colors',invalidColor:'Enter a color as #RRGGBB',invalidValue:'Check the number and allowed range',lowContrast:'Text has low contrast against its background. Adjust or reset the colors.',percentColor:'Percentage',ringColor:'Arc',backgroundColor:'Circle background',pillColor:'Pill background',pillTextColor:'Pill text',tooltipColor:'Tooltip background',tooltipTextColor:'Tooltip text',tooltipBorderColor:'Tooltip border',trackColor:'Track color',warningColor:'Remaining ≤30%',criticalColor:'Remaining ≤10%',presets:'Color presets',milliseconds:'ms',tipHint:'Hover for the window and reset time'});
Object.assign(t,ru?{autosave:'Изменения сохраняются автоматически',saving:'Сохраняем…',saved:'Сохранено автоматически',done:'Готово',editColor:'Изменить цвет',defaultColor:'По умолчанию',eyedropper:'Пипетка',pickUnavailable:'Пипетка недоступна. Используй HEX или ползунки.',red:'Красный',green:'Зелёный',blue:'Синий',resetUnknown:'Сервис не передал данные о сбросах',noResets:'Нет доступных сбросов',usageReset:'Сброс лимита',fullReset:'Полный сброс (неделя + 5 ч)',noExpiry:'Срок действия не указан',expired:'Срок истёк',resetHint:'Применение и подтверждение — в ChatGPT. Выбери нужный аккаунт или рабочее пространство.',detailsUnavailable:'Сроки действия не получены'}:{autosave:'Changes save automatically',saving:'Saving…',saved:'Saved automatically',done:'Done',editColor:'Edit color',defaultColor:'Use default',eyedropper:'Eyedropper',pickUnavailable:'Eyedropper unavailable. Use HEX or the sliders.',red:'Red',green:'Green',blue:'Blue',resetUnknown:'The service did not return reset data',noResets:'No resets available',usageReset:'Usage reset',fullReset:'Full reset (Weekly + 5 hr)',noExpiry:'No expiration returned',expired:'Expired',resetHint:'Apply and confirm in ChatGPT. Select the correct account or workspace.',detailsUnavailable:'Expiration details unavailable'});
Object.assign(t,ru?{overview:'Обзор',general:'Общие',language:'Язык',browserLanguage:'Авто',widget:'Плавающий индикатор',resetDetails:'Сроки действия',manageResets:'Лимиты и сбросы',tooltipFontSize:'Размер текста',tooltipWidth:'Ширина подсказки',transfer:'Перенос настроек',exportSettings:'Экспорт файла',importSettings:'Импорт файла',backupHint:'Стиль меняет только оформление. Все настройки включают язык, режим, положение и частоту обновления. Без данных аккаунта.',exported:'Экспорт запущен',imported:'Настройки импортированы',undoImport:'Отменить',importUndone:'Предыдущие настройки восстановлены',importInvalid:'Не удалось применить. Вставь корректный JSON Limit Live до 64 КБ.',transferError:'Не удалось открыть или сохранить файл',regular:'Обычная',medium:'Средняя',semibold:'Полужирн.',bold:'Жирная',settingsHint:'Изменения сохраняются автоматически',remainingLabel:'Остаток лимита'}:{overview:'Overview',general:'General',language:'Language',browserLanguage:'Browser',widget:'Floating widget',resetDetails:'Expiration details',manageResets:'Limits & resets',tooltipFontSize:'Text size',tooltipWidth:'Tooltip width',transfer:'Settings backup',exportSettings:'Export file',importSettings:'Import file',backupHint:'Appearance covers the widget style. All settings also include language, mode, position and refresh interval. No account data.',exported:'Export started',imported:'Settings imported',undoImport:'Undo',importUndone:'Previous settings restored',importInvalid:'Could not import. Provide a valid Limit Live settings or appearance JSON up to 64 KB.',transferError:'Could not open or save the file',regular:'Regular',medium:'Medium',semibold:'Semibold',bold:'Bold',settingsHint:'Changes save automatically',remainingLabel:'Allowance remaining'});
Object.assign(t,ru?{openUsage:'К лимитам',moreResetDetails:'Часть сроков действия не получена',lastReset:'Последний сброс аккаунта',notProvided:'Нет данных',lastResetHint:'Этот API не передаёт время последнего сброса. Дата выдачи сохранённого сброса и изменение лимита не подтверждают его использование.',usageFallback:'Если ссылка не открылась: ChatGPT → Настройки → Использование. Проверь аккаунт и рабочее пространство.',historyRoute:'История сохранённых сбросов: приложение → Settings → Usage & billing → History.'}:{openUsage:'Open Usage',moreResetDetails:'Some expiration details are unavailable',lastReset:'Last account reset',notProvided:'Not provided',lastResetHint:'This API does not return the last reset time. A banked-reset grant date or an allowance change does not establish when a reset was used.',usageFallback:'If the link does not open: ChatGPT → Settings → Usage. Check the account and workspace.',historyRoute:'Banked reset history: desktop app → Settings → Usage & billing → History.'});
Object.assign(t,ru?{widgetTab:'Виджет',hoverTab:'Подсказка',appTab:'Общие',transferTab:'Перенос',alerts:'Предупреждения',preview:'Предпросмотр',hoverHint:'Остаток, следующее обновление и сроки действия сохранённых сбросов.',resetHelp:'История и помощь',bankedResets:'Сохранённые сбросы',iconOnly:'Только иконка',resetsIn:'Обновится через',expires:'Использовать до',expiresIn:'Срок истечёт через',modeHint:'Процент на иконке Chrome остаётся видимым.',fresh:'Обновлено',auto:'Обновляется автоматически',showFiveHour:'Мини-виджет 5 часов',showPeriodTags:'Подписи 7д / 5ч',showPacing:'Прогноз темпа',widgetLayout:'Расположение пары',layoutRow:'Рядом',layoutColumn:'Стопкой',shortWeekly:'7д',shortFiveHour:'5ч',shortOther:'О'}:{widgetTab:'Widget',hoverTab:'Tooltip',appTab:'General',transferTab:'Backup',alerts:'Alerts',preview:'Live preview',hoverHint:'Remaining allowance, next refresh and saved-reset expiration.',resetHelp:'History & help',bankedResets:'Saved resets',iconOnly:'Toolbar only',resetsIn:'Refreshes in',expires:'Use by',expiresIn:'Expires in',modeHint:'The Chrome toolbar percentage stays visible.',fresh:'Updated',auto:'Updates automatically',showFiveHour:'5-hour mini widget',showPeriodTags:'7d / 5h labels',showPacing:'Pace forecast',widgetLayout:'Pair layout',layoutRow:'Side by side',layoutColumn:'Stacked',shortWeekly:'7d',shortFiveHour:'5h',shortOther:'W'});
Object.assign(t,ru?{dblClickHint:'Двойной клик по ползунку сбрасывает к значению по умолчанию',resetParam:'Сбросить',extended:'Расш.',customPreset:'Свои',paceAhead:'запас темпа',paceSteady:'Ровный темп',paceDepleted:'Исчерпан',paceRunsOut:'Темп: хватит на ~',paceLeft:'',refreshNow:'Обновить сейчас',refreshCooldown:'Обновление каждые 5 сек.',copyAppearance:'Копировать стиль',copySettings:'Копировать всё',copiedAppearance:'Стиль скопирован в буфер',copiedSettings:'Настройки скопированы в буфер',copyFallback:'Буфер недоступен — выдели и скопируй JSON ниже',pasteJson:'Ввести JSON',pasteClipboard:'Импорт из буфера',applyJson:'Применить JSON',jsonPlaceholder:'Вставь JSON настроек или стиля Limit Live…',personalDefault:'Личный пресет',saveAsDefault:'Сохранить пресет',applyDefault:'Применить пресет',clearDefault:'Удалить',defaultSaved:'Текущие настройки сохранены как пресет',defaultApplied:'Применён твой пресет по умолчанию',defaultCleared:'Сохранённый пресет удалён',defaultEmpty:'Пресет пока не сохранён',channelResetHint:'Двойной клик по ползунку — сброс канала',filesSection:'Файл JSON',clipboardSection:'Буфер обмена и JSON',displayMetric:'Отображение',metricRemaining:'Остаток',metricUsed:'Расход',used:'использовано',warningAt:'Порог внимания',criticalAt:'Критический порог',thresholdOff:'Выкл.',copyStatus:'Копировать статус',statusCopied:'Статус скопирован',jsonValidPrefix:'Готово',jsonInvalidShort:'Вставь корректный JSON Limit Live',jsonKindAppearance:'Стиль',jsonKindSettings:'Все настройки',badgeSource:'Значок в панели',badgeWeekly:'Неделя (7д)',badgeFiveHour:'5 часов (5ч)',badgeLowest:'Минимум',badgeSourceHint:'Выбирает окно лимита для процента и предупреждения на иконке Chrome.'}:{dblClickHint:'Double-click any slider to reset its value',resetParam:'Reset',extended:'Ext',customPreset:'Custom',paceAhead:'pace buffer',paceSteady:'On linear pace',paceDepleted:'Depleted',paceRunsOut:'At this pace ~',paceLeft:' left',refreshNow:'Refresh now',refreshCooldown:'Refresh available every 5s',copyAppearance:'Copy appearance',copySettings:'Copy settings',copiedAppearance:'Appearance JSON copied',copiedSettings:'Settings JSON copied',copyFallback:'Clipboard unavailable — copy JSON below',pasteJson:'Edit JSON',pasteClipboard:'Import clipboard',applyJson:'Apply JSON',jsonPlaceholder:'Paste Limit Live settings or appearance JSON…',personalDefault:'Personal default preset',saveAsDefault:'Save as default',applyDefault:'Apply default',clearDefault:'Clear',defaultSaved:'Saved as personal default preset',defaultApplied:'Personal default preset applied',defaultCleared:'Saved default preset cleared',defaultEmpty:'No personal default saved yet',channelResetHint:'Double-click slider to reset channel',filesSection:'File backup',clipboardSection:'Clipboard & JSON',displayMetric:'Display',metricRemaining:'Remaining',metricUsed:'Used',used:'used',warningAt:'Warning at',criticalAt:'Critical at',thresholdOff:'Off',copyStatus:'Copy status',statusCopied:'Status copied',jsonValidPrefix:'Ready',jsonInvalidShort:'Enter valid Limit Live JSON',jsonKindAppearance:'Appearance',jsonKindSettings:'All settings',badgeSource:'Toolbar badge',badgeWeekly:'Weekly (7d)',badgeFiveHour:'5-hour (5h)',badgeLowest:'Lowest',badgeSourceHint:'Chooses which quota window drives the Chrome icon percentage and alert.'});
Object.assign(t,ru?{
  fast:'Fast 1.5x',standard:'Стандартная',pool:'Общий лимит',
  speedHint:'Для GPT-6.3 Astra режим Fast 1.5x обозначает скорость. Расход зависит от тарифа и задачи. Проценты передаёт сервер.',
  monoHint:'Дуга меняет цвет по остатку. Образец показывает итог, HEX — базовый цвет. Свой цвет заменяет автоматический. Фон и текст остаются серыми.',
  low:'Мало',critical:'Критично',loadingPool:'Проверяем общий лимит…',today:'Сегодня',shortcuts:'Клавиши',minValue:'Минимум',atMost:'Максимум',
  keyHint:'S открывает настройки, O — обзор. В обзоре C копирует статус, R обновляет данные. Клавиши 1–5 выбирают раздел настроек. Раскладка любая.',
  fitHint:'На странице размер подстраивается под окно.',resetHintKey:'Двойной клик или клавиша Delete — сброс.'
}:{
  fast:'Fast 1.5x',standard:'Standard',pool:'Shared allowance',
  speedHint:'For GPT-6.3 Astra, Fast 1.5x describes speed. Usage varies by plan and task. Percentages come from the server.',
  monoHint:'The arc follows your balance. Swatches show the result, HEX shows the base. Custom colors override automatic tones. Text and backgrounds stay neutral.',
  low:'Low',critical:'Critical',loadingPool:'Checking shared allowance…',today:'Today',shortcuts:'Shortcuts',minValue:'Minimum',atMost:'Maximum',
  keyHint:'S opens Settings, O opens Overview. In Overview, C copies status and R refreshes. In Settings, 1–5 switch sections. Works on either keyboard layout.',
  fitHint:'On the page, the widget fits the available space.',resetHintKey:'Double-click or press Delete to reset.'
});
Object.assign(t,ru?{
  compare:'Сравнивать профили',compareHint:'До 6 профилей в этом сеансе Chrome. Выключи, чтобы удалить сравнение. Данные открытых вкладок продолжат обновляться.',
  profileError:'Не удалось изменить сравнение профилей',profiles:'Лимиты профилей',work:'Рабочий',personal:'Личный',profile:'Профиль',
  active:'Выбран',cached:'Снимок',live:'Онлайн',full:'Полный сброс',weeklyReset:'Недельный сброс',fiveHourReset:'5-часовой сброс',speed:'Скорость',noCost:'Расход общего лимита 0',
  perHour:'п.п./ч',recent:'Темп',average:'Ср.',untilRefresh:'Хватит до сброса',
  reviewing:'Пока мало данных',flat:'Расхода не видно',check:'Проверь данные в ChatGPT.',
  depleted:'Лимит исчерпан. Если работа не может ждать, проверь полный сброс до истечения срока.',
  shortfall:'Лимит может закончиться раньше срока полного сброса. Проверь его в разделе «Использование», когда остаток приблизится к нулю.',
  refresh:'Лимит обновится сам до истечения срока полного сброса. Сначала дождись обновления.',
  expiresFirst:'При таком темпе срок полного сброса истечёт раньше, чем понадобится сброс. Проверь планы на ближайшие часы.',
  review:'Полный сброс скоро истечёт. Проверь срок и остаток перед большой задачей.',
  resetAdvice:'Совет по сбросу',forecastToggle:'Прогноз расхода и советы по сбросу'
}:{
  compare:'Compare profiles',compareHint:'Up to 6 profiles in this Chrome session. Turn off to clear comparisons. Open tabs keep updating.',
  profileError:'Could not update profile comparison',profiles:'Profile allowances',work:'Work',personal:'Personal',profile:'Profile',
  active:'Selected',cached:'Cached',live:'Live',full:'Full reset',weeklyReset:'Weekly reset',fiveHourReset:'5-hour reset',speed:'Speed',noCost:'0 shared usage',
  perHour:'pp/h',recent:'Recent',average:'Avg',untilRefresh:'Lasts to refresh',
  reviewing:'Collecting data',flat:'No recent use',check:'Check usage in ChatGPT.',
  depleted:'Limit reached. If work can’t wait, review your full reset before it expires.',
  shortfall:'You may run out before the full reset expires. Check Usage when the balance gets low.',
  refresh:'Your allowance should refresh before the full reset expires. Wait for the refresh first.',
  expiresFirst:'At this pace the full reset will expire before you need it. Check your upcoming workload.',
  review:'A full reset is expiring. Check the deadline and balance before a large task.',
  resetAdvice:'Reset advice',forecastToggle:'Burn rate and reset advice'
});

Object.assign(t,ru?{
  digits:'Числа', pair:'Периоды и прогноз', arc:'Дуга и фон', accountData:'Профили и обновление',
  clipboardFallback:'Вставь JSON в поле ниже и нажми «Применить JSON».',
  transferChanged:'Настройки изменились. Повтори импорт, чтобы применить снимок.',
  tryAgain:'Повторить сохранение',previewOff:'Подсказки выключены',previewFit:'Уменьшено',draft:'Предпросмотр без сохранения',
  copyAllLabel:'Копировать все настройки'
}:{
  digits:'Numbers', pair:'Periods and forecast', arc:'Arc and background', accountData:'Profiles and refresh',
  clipboardFallback:'Paste JSON below, then choose Apply JSON.',
  transferChanged:'Settings changed. Repeat the import to apply this snapshot.',
  tryAgain:'Retry save',previewOff:'Tooltips are off',previewFit:'Scaled down',draft:'Previewing unsaved changes',
  copyAllLabel:'Copy all settings'
});
return t;
}
const t=words(false);
function setLanguage(value='en'){
  const selected=value==='system'?(globalThis.chrome?.i18n?.getUILanguage?.()||navigator.language||'en').toLowerCase().startsWith('ru')?'ru':'en':value==='ru'?'ru':'en';
  if(language===selected)return false;
  language=selected;ru=selected==='ru';Object.assign(t,words(ru));return true;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  bolt:'M13.5 2 4 14h7l-.5 8L20 10h-7z',
  clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  close:'m6 6 12 12M18 6 6 18',
  arrow:'M5 12h14m-5-5 5 5-5 5',
  dock:'M4 4h16v16H4zM12 20v-8h8',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  upload:'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
  logo:'M19.3 7a9 9 0 1 1-5.9-3.9M12 12l6-6',
  reset:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5',
  copy:'M8 8h12v12H8zM16 8V4H4v12h4',
  paste:'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6v4H9z',
  refresh:'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5',
  check:'M20 6 9 17l-5-5'
};
const gearPath=Array.from({length:32},(_,i)=>{const a=(-95.625+i*11.25)*Math.PI/180,r=[10,10,8,8][i%4];return `${i?'L':'M'}${(12+Math.cos(a)*r).toFixed(3)} ${(12+Math.sin(a)*r).toFixed(3)}`}).join(' ')+'Z';
const svg=(name,cls='')=>`<svg class="${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${name==='gear'?gearPath:paths[name]||paths.logo}"/>${name==='gear'?'<circle cx="12" cy="12" r="3.1"/>':''}</svg>`;
const numberFormats=new Map();
function percent(n,decimals=1){
  const digits=[0,1,2].includes(decimals)?decimals:1,key=language+':'+digits;
  let formatter=numberFormats.get(key);if(!formatter){formatter=new Intl.NumberFormat(language,{maximumFractionDigits:digits});numberFormats.set(key,formatter);}
  return formatter.format(n)+'%';
}
function label(w){return w.kind==='weekly'?t.weekly:w.kind==='fiveHour'?t.fiveHour:w.seconds?`${t.window} · ${Math.round(w.seconds/3600*10)/10}${t.hours}`:t.unknown;}
function shortTag(w){if(!w)return '';return w.kind==='weekly'?t.shortWeekly:w.kind==='fiveHour'?t.shortFiveHour:w.seconds?`${Math.round(w.seconds/3600)}${t.hours}`:t.shortOther;}
function durationMs(ms){
  let m=Math.ceil(ms/60000);if(m<=0)return '';
  const d=Math.floor(m/1440),h=Math.floor(m%1440/60);
  return `${d?`${d}${t.days} `:''}${h?`${h}${t.hours} `:''}${m%60}${t.minutes}`;
}
function countdown(at){if(!at)return '';const left=at-Date.now();return left<=0?t.awaiting:durationMs(left);}
// Rates are in percentage points per hour. The ETA is anchored to the
// observation, so an idle popup does not invent extra available hours.
function projected(w,state,now=Date.now()){
  if(!state)return paceSummary(w);
  if(C.badge(state,now).stale)return null;
  const pace=C.pacing(w,now);
  const tierRate=C.tierRate(w,state.usage);
  const burn=C.burnRate(tierRate==null?w:{...w,recentRate:tierRate},state.updatedAt,now);
  if(!pace&&!burn)return null;
  const base={...pace,status:'steady',text:w.recentRate===0||w.remaining===100?t.flat:t.reviewing};
  if(!burn)return base;
  if(burn.source==='empty')return {...base,status:'depleted',text:t.paceDepleted};
  const ms=burn.endsAt-now;
  const span=burn.beforeRefresh?ms:w.resetAt-now;
  const duration=span<3600000?Math.max(1,Math.ceil(span/60000))+t.minutes:
    new Intl.NumberFormat(language,{maximumFractionDigits:1}).format(span/3600000)+' '+t.hours;
  const text=!burn.beforeRefresh?t.untilRefresh+' · '+duration:ms<=0?t.check:
    (ru?'Хватит на ≈':'≈')+duration+(ru?'':' left');
  const rate=burn.rate<.01?(ru?'<0,01':'<0.01'):new Intl.NumberFormat(language,{maximumFractionDigits:2}).format(burn.rate);
  return {...base,status:burn.beforeRefresh?'fast':'ahead',text,rate:rate+' '+t.perHour,
    source:tierRate!=null?effortName(state.usage.effort):burn.source==='recent'?t.recent:t.average};
}
function paceHTML(p,tip=false){
  if(!p)return '';
  const rate=p.rate?`<span class="burn-rate" title="${esc(p.source)}">${esc(p.source)} · ${esc(p.rate)}</span>`:'';
  return `<div class="${tip?'tip-pace':'pace-line'}" data-pace="${p.status}">${esc(p.text)}${rate}</div>`;
}
function redemptionWindow(a,now=Date.now(),short=false){
  if(!a?.windowStart)return '';
  const day=at=>new Date(at).toDateString();
  const stamp=at=>day(at)===day(now)?shortTime(at):new Intl.DateTimeFormat(language,{
    day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'
  }).format(at);
  const immediate=ru?'сейчас':'now';
  let span=immediate;
  if(!a.due){
    const from=stamp(a.windowStart);
    const to=day(a.windowStart)===day(a.windowEnd)?shortTime(a.windowEnd):stamp(a.windowEnd);
    span=from+'–'+to;
  }else if(a.windowEnd-now>=60000)span=immediate+' – '+stamp(a.windowEnd);
  const optional=a.reason==='expiresFirst';
  if(short)return (optional?(ru?'Если нужен · ':'If needed · '):(ru?'Применить · ':'Redeem · '))+span;
  return (optional?(ru?'Если нужен сброс, лучше применить ':'If needed, best time to redeem · '):
    (ru?'Лучшее время для сброса · ':'Best time to redeem · '))+span;
}
function adviceParts(state,cfg={},now=Date.now()){
  const a=cfg.showPacing===false?null:C.redemption(state,now);
  if(!a)return null;
  const scope=a.scope==='full'?t.full:a.scope==='weekly'?t.weeklyReset:t.fiveHourReset;
  const explanations=ru?{
    depleted:'Лимит исчерпан. Сброс пригодится, если нельзя ждать.',
    shortfall:'При текущем темпе запас закончится раньше срока действия сброса.',
    refresh:'Лимит обновится сам. Сначала дождись обновления.',
    expiresFirst:'Запаса должно хватить. Сброс пригодится перед большой задачей.',
    review:'Проверь остаток и срок действия перед большой задачей.'
  }:{
    depleted:'The limit is reached. Consider a reset if work cannot wait.',
    shortfall:'At this pace the allowance will run out before the reset expires.',
    refresh:'Wait for the scheduled refresh before using a reset.',
    expiresFirst:'You have enough at this pace. Consider a reset only for a larger task.',
    review:'Check your balance and the expiry before a large task.'
  };
  const kind=a.kind&&a.scope==='full'&&a.reason!=='review'?' · '+label({kind:a.kind}):'';
  return {a,reason:scope+kind+' · '+explanations[a.reason],timing:redemptionWindow(a,now)};
}
function adviceText(state,cfg={}){
  const parts=adviceParts(state,cfg);
  return parts?[parts.reason,parts.timing].filter(Boolean).join(' '):'';
}
function adviceHTML(state,cfg={}){
  const p=adviceParts(state,cfg);
  if(!p)return '';
  const timing=p.timing?`<strong class="redeem-time" data-due="${p.a.due}">${esc(p.timing)}</strong>`:'';
  return `<p class="reset-advice" role="note" aria-label="${t.resetAdvice}">${timing}${esc(p.reason)}</p>`;
}
function liveClock(at,now=Date.now()){
  if(at<=now)return t.expired;
  const total=Math.ceil((at-now)/1000);
  const pad=x=>String(x).padStart(2,'0');
  return `${Math.floor(total/3600)}${t.hours} ${pad(Math.floor(total/60)%60)}${t.minutes} ${pad(total%60)}${ru?'с':'s'}`;
}
function clockHTML(at,now){
  return `<span data-clock="${at}" role="timer" aria-live="off">${liveClock(at,now)}</span>`;
}
// Update only text while the deadline stays in the same urgency band.
function tickClocks(root,now=Date.now()){
  let crossed=false;
  for(const node of root.querySelectorAll?.('[data-clock]')||[]){
    const at=Number(node.dataset.clock);
    const tone=node.closest('[data-expiry]')?.dataset.expiry;
    if(tone!==C.expiryTone(at,now))crossed=true;
    const value=liveClock(at,now);
    if(node.textContent!==value)node.textContent=value;
  }
  return crossed;
}
function profilesHTML(profiles,cfg={},hasActive=true,now=Date.now()){
  if(!Array.isArray(profiles)||profiles.length<(hasActive?2:1))return '';
  const items=profiles.slice(0,6).map(row=>{
    const state=row.state,usage=state?.usage;
    if(!usage?.windows?.length)return '';
    const kind=['personal','work'].includes(row.kind)?row.kind:'profile';
    const number=Number.isInteger(row.number)&&row.number>1?' '+row.number:'';
    const title=t[kind]+number;
    const stale=C.badge(state,now).stale;
    const connected=row.connected&&!stale;
    const status=connected?(row.active?t.active:t.live):t.cached;
    const windows=usage.windows.map(w=>{
      const m=windowMetric(w,cfg);
      const due=w.resetAt&&w.resetAt<=now;
      const val=due?'—':percent(m.value,cfg.decimals);
      const tone=due||!connected||cfg.adaptiveColors===false?'unknown':C.limitTone(w.remaining,cfg);
      return `<div class="profile-window" data-tone="${tone}"><span>${esc(label(w))}</span><b>${esc(val)}</b></div>`;
    }).join('');
    const next=C.nextReset(usage,now);
    const at=next?.deadline,tone=C.expiryTone(at,now);
    const resetName=next?.scope==='weekly'?t.weeklyReset:next?.scope==='fiveHour'?t.fiveHourReset:t.full;
    const a=connected&&cfg.showPacing!==false?C.redemption(state,now):null;
    const time=redemptionWindow(a,now,true);
    const clock=next?`<div class="profile-reset" data-expiry="${tone}"${at?' title="'+esc(t.expires+' '+dateTime(at))+'"':''}><span>${resetName}</span><strong class="deadline">${['soon','urgent'].includes(tone)?svg('clock'):''}${at?clockHTML(at,now):t.noExpiry}</strong>${time?`<span class="redeem-time" data-due="${a.due}">${esc(time)}</span>`:''}</div>`:'';
    const when=now-state.updatedAt>=86400000?dateTime(state.updatedAt):shortTime(state.updatedAt);
    return `<section class="profile" data-profile="${kind}" data-active="${row.active?'yes':'no'}" aria-label="${esc(title)}"${row.active?' aria-current="true"':''}>
      <div class="profile-head"><strong>${esc(title)}</strong><small>${status}</small></div>
      <div class="profile-windows">${windows}</div>${clock}
      <small class="profile-checked" title="${esc(dateTime(state.updatedAt))}">${t.checked} ${esc(when)}</small>
    </section>`;
  }).join('');
  return `<div class="profile-grid" role="group" aria-label="${t.profiles} · ${cfg.metric==='used'?t.used:t.remaining}">${items}</div>`;
}

function paceSummary(w){
  const p=C.pacing(w);if(!p)return null;
  let text='';
  if(p.status==='depleted')text=t.paceDepleted;
  else if(p.status==='fast'&&p.exhaustMs!==null)text=`${t.paceRunsOut}${durationMs(p.exhaustMs)}${t.paceLeft}`;
  else if(p.status==='ahead')text=`+${Math.round(p.delta)}% ${t.paceAhead}`;
  else text=t.paceSteady;
  return {...p,text};
}
function colorLabel(key,cfg={}){
  if(key==='warning'||key==='critical'){
    const warn=Number.isFinite(cfg?.warningAt)?Math.round(cfg.warningAt):30;
    const crit=Number.isFinite(cfg?.criticalAt)?Math.min(warn,Math.round(cfg.criticalAt)):Math.min(warn,10);
    const threshold=key==='warning'?warn:crit;
    if(!threshold)return `${t[key+'At']} (${t.thresholdOff})`;
    const usedMode=cfg?.metric==='used',shown=usedMode?100-threshold:threshold;
    return usedMode?(ru?`Расход ≥${shown}%`:`Used ≥${shown}%`):(ru?`Остаток ≤${shown}%`:`Remaining ≤${shown}%`);
  }
  return t[key+'Color'];
}
function windowMetric(w,cfg={}){
  const usedMode=cfg?.metric==='used',remaining=w?.remaining??0;
  const value=w?(usedMode?(Number.isFinite(w.used)?w.used:Math.round((100-remaining)*1e6)/1e6):remaining):0;
  return {remaining,value,usedMode,unitText:usedMode?t.used:t.remaining};
}
function alertMark(tone){
  if(tone==='normal')return '';
  const critical=tone==='danger'||tone==='critical';
  return `<span class="alert-mark" role="img" aria-label="${critical?t.critical:t.low}" title="${critical?t.critical:t.low}">${critical?'!!':'!'}</span>`;
}
function meters(usage,cfg={},state=null){
  const dual=usage.windows.length===2,decimals=cfg?.decimals??1,showPace=cfg?.showPacing!==false;
  const cards=usage.windows.map((w,i)=>{
    const m=windowMetric(w,cfg);
    const rawTone=cfg.adaptiveColors===false?'normal':C.limitTone(w.remaining,cfg),tone=rawTone==='critical'?'danger':rawTone==='warning'?'warning':'normal';
    const chip=shortTag(w),pace=showPace?projected(w,state):null;
    const markLeft=pace?(m.usedMode?Math.round((100-pace.timeRemainingPercent)*10)/10:pace.timeRemainingPercent):0;
    const mark=Number.isFinite(markLeft)&&pace?`<div class="pace-mark" style="left:${markLeft}%" aria-hidden="true"></div>`:'';
    return `<section class="quota ${i?'secondary':'primary'}${dual?' compact-card':''}" data-tone="${tone}" data-adaptive="${cfg.adaptiveColors!==false&&!(state&&C.badge(state,Date.now()).stale)}"><div class="quota-line"><span class="quota-name">${esc(label(w))}${alertMark(tone)}</span>${dual&&chip?`<span class="quota-chip">${esc(chip)}</span>`:''}${dual?'':`<div class="quota-value"><strong>${esc(percent(m.value,decimals))}</strong><small>${m.unitText}</small></div>`}</div>${dual?`<div class="quota-value"><strong>${esc(percent(m.value,decimals))}</strong><small>${m.unitText}</small></div>`:''}<div class="track" role="meter" aria-label="${esc(label(w)+' '+m.unitText)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${m.value}"><div class="fill ${tone==='normal'?'':tone}" style="width:${m.value}%"></div>${mark}</div><div class="reset"><span>${dual?t.reset:t.resetsIn}</span><strong>${esc(countdown(w.resetAt)||'—')}</strong></div>${w.resetAt?`<div class="reset-date">${timeHTML(w.resetAt)}</div>`:''}${paceHTML(pace)}</section>`;
  }).join('');
  return dual?`<div class="quota-grid">${cards}</div>`:cards;
}
const numericControls=Object.fromEntries(Object.entries(C.NUMERIC_SPECS)
  .filter(([key])=>key!=='diameter')
  .map(([key,s])=>[key,{...s,min:s.rail[0],max:s.rail[1]}]));
function displayNumber(key,cfg){
  if(key!=='numberScale')return cfg[key];
  return Number((cfg.numberScale*100).toPrecision(15));
}
const toggles=['roundCaps','track','shadow','adaptiveColors','tooltip','showFiveHour','showPeriodTags','showPacing'];
const radioGroups={
  fontWeight:['400','500','600','700'],
  decimals:['0','1','2'],
  widgetLayout:['row','column'],
  metric:['remaining','used'],
  language:['en','ru','system'],
  theme:['dark','light','system'],
  position:['left','right'],
  badgeSource:['weekly','fiveHour','lowest']
};
function unitLabel(key,spec){return key==='interval'?t.sec:key==='tooltipDelay'?t.milliseconds:spec.unit;}
function resetTitle(labelText,defVal,unit){return ru?`${t.resetParam} «${labelText}» к ${defVal} ${unit}`:`${t.resetParam} ${labelText} to ${defVal} ${unit}`;}
function sliderHint(defVal,unit){return ru?`Двойной клик — сброс к ${defVal} ${unit}`:`Double-click to reset to ${defVal} ${unit}`;}
function numberControl(key){
  const n=numericControls[key],unit=unitLabel(key,n);
  return `<div class="slider-field"><div class="slider-head"><label for="${key}">${t[key]}</label><span class="slider-right"><span class="extended-badge" id="${key}Range_ext" hidden>${t.extended}</span><span class="number-control"><input id="${key}" type="number" step="${n.integer?1:'any'}" inputmode="decimal" aria-label="${esc(t[key])}"><span>${unit}</span></span><button type="button" class="reset-chip" id="reset_${key}" aria-label="${esc(resetTitle(t[key],n.default,unit))}" title="${esc(resetTitle(t[key],n.default,unit))}">${svg('reset')}</button></span></div><input id="${key}Range" class="field-range" type="range" min="${n.min}" max="${n.max}" step="${n.step}" aria-label="${esc(t[key])}" title="${esc(sliderHint(n.default,unit))}"></div>`;
}
function diameterPrefControl(){
  const d=C.NUMERIC_SPECS.diameter;
  return `<div class="slider-field"><div class="slider-head"><label for="diameterPrefNumber">${t.circleSize}</label><span class="slider-right"><span class="extended-badge" id="diameterPrefRange_ext" hidden>${t.extended}</span><span class="number-control"><input id="diameterPrefNumber" type="number" step="1" inputmode="numeric" aria-label="${esc(t.circleSize)}"><span>px</span></span><button type="button" class="reset-chip" id="reset_diameterPref" aria-label="${esc(resetTitle(t.circleSize,d.default,'px'))}" title="${esc(resetTitle(t.circleSize,d.default,'px'))}">${svg('reset')}</button></span></div><input id="diameterPrefRange" class="field-range" type="range" min="${d.rail[0]}" max="${d.rail[1]}" step="1" aria-label="${esc(t.circleSize)}" title="${esc(sliderHint(d.default,'px'))}"></div>`;
}
function toggleControl(key){return `<label class="check-row">${key==='showPacing'?t.forecastToggle:t[key]}<input id="${key}" type="checkbox" role="switch"></label>`;}
function radioControl(key,labelText,options,extraClass=''){
  return `<div class="control-block"><span class="control-label" id="${key}Label">${labelText}</span><div id="${key}" class="segments ${extraClass}" role="radiogroup" aria-labelledby="${key}Label">${options.map(([val,text,styleAttr])=>`<button type="button" role="radio" id="${key}_${val}" data-group="${key}" data-value="${val}" aria-checked="false"${styleAttr?` style="${styleAttr}"`:''}>${text}</button>`).join('')}</div></div>`;
}
function colorControl(key){
  return `<div class="color-item" id="colorItem_${key}"><div class="color-row"><label id="colorLabel_${key}" for="hex_${key}">${t[key+'Color']}</label><span class="color-control"><button type="button" class="color-swatch" id="color_${key}" aria-label="${esc(t.editColor+' · '+t[key+'Color'])}" aria-expanded="false" aria-controls="colorEditor"></button><input id="hex_${key}" class="hex" type="text" maxlength="24" spellcheck="false" aria-label="${esc(t[key+'Color'])} HEX / RGB" placeholder="#RRGGBB" autocomplete="off"><button type="button" class="reset-chip" id="resetColor_${key}" aria-label="${esc(t.resetParam+' · '+t[key+'Color'])}" title="${esc(t.defaultColor)}">${svg('reset')}</button></span></div></div>`;
}
const settingsSections=[['geometryGroup','Widget','widgetTab'],['colorsGroup','Colors','colors'],['tooltipGroup','Hover','hoverTab'],['generalGroup','App','appTab'],['backupGroup','Backup','transferTab']];
function controls({mode=true}={}){
  const section=(id,title,body)=>`<section class="settings-group" id="${id}" role="tabpanel" aria-labelledby="pref_${id}" hidden><h2 class="settings-title${['tooltipGroup','generalGroup','colorsGroup'].includes(id)?' sr-only':''}">${title}</h2>${body}</section>`;
  const colorGroup=(title,keys)=>`<div class="field-group"><h3>${title}</h3>${keys.map(colorControl).join('')}</div>`;
  return `<section class="preferences" id="prefs" hidden>
    ${mode?`<div id="mode" class="segments mode" role="radiogroup" aria-label="${t.display}"><button type="button" role="radio" id="modePanel" aria-checked="false">${t.panel}</button><button type="button" role="radio" id="modeCompact" aria-checked="false">${t.compact}</button><button type="button" role="radio" id="modeIcon" aria-checked="false">${t.iconOnly}</button></div>`:''}
    <div class="settings-head"><nav class="settings-nav" role="tablist" aria-label="${t.settings}">${settingsSections.map(([id,,key],i)=>`<button type="button" id="pref_${id}" role="tab" aria-controls="${id}" aria-keyshortcuts="${i+1}" title="${esc(t[key])} · ${i+1}">${t[key]}</button>`).join('')}</nav>
    <div id="appearancePreview" class="appearance-preview" hidden></div></div>
    ${section('generalGroup',t.general,`${radioControl('language',t.language,[['en','English'],['ru','Русский'],['system',t.browserLanguage]])}${radioControl('theme',t.theme,[['dark',t.dark],['light',t.light],['system',t.system]])}${radioControl('position',t.position,[['left',t.left],['right',t.right]])}<button type="button" id="dock" class="text-button">${svg('dock')}${t.dock}</button><div class="field-group"><h3>${t.accountData}</h3>${radioControl('badgeSource',t.badgeSource,[['weekly',t.badgeWeekly],['fiveHour',t.badgeFiveHour],['lowest',t.badgeLowest]])}<p class="note micro-hint">${t.badgeSourceHint}</p>
      <div class="profile-options"><label class="check-row">${t.compare}<input type="checkbox" role="switch" id="compareProfiles" aria-describedby="compareHint" disabled></label><p class="note" id="compareHint">${t.compareHint}</p></div><div class="slider-stack">${numberControl('interval')}</div></div><div class="field-group"><h3>${t.shortcuts}</h3><p class="note">${t.keyHint}</p><p class="note">${t.speedHint}</p></div>`)}
    ${section('geometryGroup',t.geometry,`<div class="slider-stack">${diameterPrefControl()}${numberControl('ringWidth')}${numberControl('numberScale')}</div><p class="note micro-hint">${t.resetHintKey} ${t.fitHint}</p><div class="field-group"><h3>${t.digits}</h3>${radioControl('fontWeight',t.fontWeight,[[400,t.regular,'font-weight:400'],[500,t.medium,'font-weight:500'],[600,t.semibold,'font-weight:600'],[700,t.bold,'font-weight:700']],'compact-segments')}<div class="settings-split">${radioControl('decimals',t.decimals,[['0','0'],['1','1'],['2','2']])}${radioControl('metric',t.displayMetric,[['remaining',t.metricRemaining],['used',t.metricUsed]])}</div></div><div class="field-group"><h3>${t.pair}</h3>${radioControl('widgetLayout',t.widgetLayout,[['row',t.layoutRow],['column',t.layoutColumn]])}${toggleControl('showFiveHour')}${toggleControl('showPeriodTags')}${toggleControl('showPacing')}</div><div class="field-group"><h3>${t.arc}</h3>${toggleControl('roundCaps')}${toggleControl('track')}${colorControl('track')}${toggleControl('shadow')}${numberControl('backgroundOpacity')}</div>`)}
    ${section('colorsGroup',t.colors,`<div class="preset-bar"><div class="segments presets" role="group" aria-label="${t.presets}"><button type="button" id="presetDark" aria-pressed="false">${t.dark}</button><button type="button" id="presetLight" aria-pressed="false">${t.light}</button></div><span id="colorCustomBadge" class="custom-badge" hidden>${t.customPreset}</span></div><p class="note micro-hint">${t.monoHint}</p>${colorGroup(t.widget,['percent','ring','background','pill','pillText'])}${colorGroup(t.tooltip,['tooltip','tooltipText','tooltipBorder'])}${colorGroup(t.alerts,['warning','critical'])}${toggleControl('adaptiveColors')}<div class="slider-stack">${numberControl('warningAt')}${numberControl('criticalAt')}</div>${colorEditor()}<button type="button" class="text-button" id="resetColors">${t.resetColors}</button><p id="contrastHint" class="note contrast-hint" role="status"></p>`)}
    ${section('tooltipGroup',t.tooltip,`${toggleControl('tooltip')}<div class="slider-stack">${numberControl('tooltipFontSize')}${numberControl('tooltipWidth')}${numberControl('tooltipDelay')}</div><p class="note">${t.hoverHint}</p>`)}
    ${section('backupGroup',t.transfer,`<p class="note backup-hint">${t.backupHint}</p>
      <div class="field-group"><h3>${t.clipboardSection}</h3><div class="backup-actions"><button type="button" id="copyAppearance" class="action-button">${svg('copy')}${t.copyAppearance}</button><button type="button" id="copySettings" class="action-button" aria-label="${esc(t.copyAllLabel)}">${svg('copy')}${t.copySettings}</button></div><div class="backup-subactions"><button type="button" id="pasteClipboard" class="action-button">${svg('paste')}${t.pasteClipboard}</button><button type="button" id="toggleJsonBox" class="text-button" aria-expanded="false" aria-controls="jsonPanel">${t.pasteJson}</button></div><div class="transfer-feedback"><p id="backupStatus" class="note" role="status" aria-live="polite"></p><button type="button" id="undoImport" class="text-button" hidden>${t.undoImport}</button></div><div id="jsonPanel" class="json-panel" hidden><textarea id="settingsJsonBox" autocomplete="off" class="json-box" rows="5" spellcheck="false" placeholder="${esc(t.jsonPlaceholder)}" aria-label="${esc(t.pasteJson)}" aria-describedby="jsonSummary"></textarea><p id="jsonSummary" class="note micro-hint" aria-live="polite" hidden></p><div class="backup-actions"><button type="button" id="applyJsonBtn" class="action-button">${svg('check')}${t.applyJson}</button></div></div></div>
      <div class="field-group"><h3>${t.personalDefault}</h3><div class="preset-card"><span id="defaultPresetStatus" class="note preset-note">${t.defaultEmpty}</span><div class="backup-actions"><button type="button" id="saveDefaultPreset" class="action-button">${t.saveAsDefault}</button><button type="button" id="applyDefaultPreset" class="action-button" disabled>${t.applyDefault}</button><button type="button" id="clearDefaultPreset" class="text-button" hidden>${t.clearDefault}</button></div></div></div>
      <div class="field-group"><h3>${t.filesSection}</h3><div class="backup-actions"><button type="button" id="exportSettings" class="action-button">${svg('download')}${t.exportSettings}</button><button type="button" id="importSettings" class="action-button">${svg('upload')}${t.importSettings}</button></div></div>
      <input type="file" id="importFile" accept=".json,application/json" hidden>`)}
    <p id="colorSaveStatus" class="note save-status" role="status" aria-live="polite">${t.autosave}</p><button type="button" id="retrySave" class="action-button" hidden>${t.tryAgain}</button><div class="reset-actions"><button type="button" id="restore" class="text-button">${t.restore}</button><a class="maker-credit" href="https://github.com/NasaatR/ChatGPT-Limit-Live" target="_blank" rel="noreferrer noopener">Made by Nasaat</a></div>
  </section>`;
}
function miniMetrics(cfg={}){
  const d=Number.isFinite(cfg.diameter)?cfg.diameter:50;
  const rw=Number.isFinite(cfg.ringWidth)?cfg.ringWidth:5;
  const diameter=Math.round(Math.max(24,Math.min(140,d*0.76)));
  const ringWidth=Math.min(Math.floor(diameter/4)/2,Math.max(1.5,Math.round(rw*0.8*2)/2));
  return {diameter,ringWidth};
}
function ringToneColor(remaining,cfg,colors){
  if(!cfg?.adaptiveColors)return colors.ring;
  const tone=C.limitTone(remaining,cfg);
  return tone==='critical'?colors.critical:tone==='warning'?colors.warning:colors.ring;
}
function previewOrbHTML(model,cfg,colors,size,mini=false,showTag=false){
  const stroke=Math.min(size/4,(cfg.ringWidth/cfg.diameter)*size);
  const ring=ringToneColor(model.remaining??model.progress,cfg,colors);
  const tone=cfg.adaptiveColors?model.tone:'normal';
  const bg=colors.background+Math.round(cfg.backgroundOpacity*2.55).toString(16).padStart(2,'0');
  const font=Math.max(8,Math.min(size*cfg.numberScale,(size-stroke*2-4)/Math.max(2.15,model.percent.length*.64+.22)));
  return `<div class="preview-slot" data-tone="${tone}" style="--preview-ring:${ring}"><div class="preview-orb${mini?' preview-mini':''}" data-tone="${tone}" style="width:${size}px;height:${size}px;color:${colors.percent};background:${bg};--preview-ring:${ring};--preview-weight:${cfg.fontWeight};--preview-font:${font.toFixed(1)}px" aria-hidden="true"><svg viewBox="0 0 ${size} ${size}"><circle cx="${size/2}" cy="${size/2}" r="${size/2-stroke/2}" fill="none" stroke="${cfg.track?colors.track:'none'}" stroke-width="${stroke}"/><circle cx="${size/2}" cy="${size/2}" r="${size/2-stroke/2}" fill="none" stroke="${ring}" stroke-width="${stroke}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${model.offset}" stroke-linecap="${cfg.roundCaps&&model.progress<100?'round':'butt'}" transform="rotate(-90 ${size/2} ${size/2})" opacity="${model.stale?.4:1}" visibility="${model.progress?'visible':'hidden'}"/></svg><strong>${esc(model.percent)}</strong></div>${showTag&&model.tag?`<span class="preview-tag">${esc(model.tag)}</span>`:''}</div>`;
}
function previewHTML(state,cfg,section='geometryGroup',draft=false){
  const m=orbModel(state||{},cfg),s=secondaryOrbModel(state||{},cfg),c=paintColors(cfg);
  const title=draft?t.draft:t.preview;
  if(section==='tooltipGroup'){
    if(!cfg.tooltip)return `<div><strong>${t.previewOff}</strong></div>`;
    // Fit to the popup without changing the saved dimensions or measuring the host page.
    const width=Math.min(cfg.tooltipWidth,420),font=Math.min(24,cfg.tooltipFontSize);
    const unit=cfg.tooltipDelay+' '+t.milliseconds;
    return `<div class="preview-tip-wrap"><small>${title} · ${cfg.tooltipWidth} px · ${unit}</small><div class="preview-tooltip" style="background:${c.tooltip};color:${c.tooltipText};border-color:${c.tooltipBorder};width:${width}px;font-size:${font}px"><span>${esc(m.label)}</span><b>${esc(m.percent)}</b></div></div>`;
  }
  const showMini=!!s,showTags=showMini&&cfg.showPeriodTags!==false;
  const stacked=showMini&&cfg.widgetLayout==='column';
  const size=Math.min(cfg.diameter,stacked?36:62);
  const primaryHtml=previewOrbHTML(m,cfg,c,size,false,showTags);
  const miniHtml=showMini?previewOrbHTML(s,{...cfg,...miniMetrics(cfg)},c,Math.max(20,Math.round(size*.76)),true,showTags):'';
  const caption=showMini?`${m.label} · ${s.label}`:m.label;
  const dimensions=cfg.diameter+' px'+(size<cfg.diameter?' · '+t.previewFit:'');
  return `<div class="preview-cluster" data-shadow="${cfg.shadow?'yes':'no'}" data-layout="${cfg.widgetLayout||'row'}">${primaryHtml}${miniHtml}</div><div><strong>${title}</strong><small>${esc(caption)} · ${dimensions}</small></div>`;
}
function sizeControl(){
  const d=C.NUMERIC_SPECS.diameter;
  return `<section class="size-control"><div class="size-heading"><label for="diameterNumber">${t.circleSize}</label><span class="slider-right"><span class="extended-badge" id="diameter_ext" hidden>${t.extended}</span><span class="number-control"><input id="diameterNumber" type="number" step="1" inputmode="numeric" value="50" aria-label="${t.circleSize}"><span>px</span></span><button type="button" class="reset-chip" id="reset_diameter" aria-label="${esc(resetTitle(t.circleSize,d.default,'px'))}" title="${esc(resetTitle(t.circleSize,d.default,'px'))}">${svg('reset')}</button></span></div><input id="diameter" type="range" min="${d.rail[0]}" max="${d.rail[1]}" step="1" value="50" aria-label="${t.circleSize}" title="${esc(sliderHint(d.default,'px'))}"><output id="diameterValue" class="sr-only" for="diameter">50 px</output><div class="size-extents"><span id="diameterMin">${d.rail[0]}</span><span id="diameterMax">${d.rail[1]} px</span></div></section>`;
}
const colorSamples=['#000000','#141414','#222222','#353535','#494949','#636363','#808080','#999999','#b8b8b8','#d4d4d4','#ededed','#ffffff'];
function colorEditor(){
  return `<section id="colorEditor" class="color-editor" role="region" aria-labelledby="colorEditorTitle" hidden><div class="color-editor-heading"><strong id="colorEditorTitle"></strong><button type="button" id="colorDone" class="done-button">${t.done}${svg('close')}</button></div><div id="colorPreview" class="color-preview"><code id="colorValue"></code><span id="colorRgbValue" class="color-rgb-readout"></span></div><div class="color-samples" role="group" aria-label="${t.presets}">${colorSamples.map((hex,i)=>`<button type="button" id="colorSample${i}" class="color-sample" aria-label="${hex}" style="--swatch:${hex}"></button>`).join('')}</div>${['R','G','B'].map((channel,i)=>`<div class="color-channel"><label for="color${channel}Number">${[t.red,t.green,t.blue][i]}</label><input type="range" id="color${channel}" min="0" max="255" step="1" aria-label="${esc([t.red,t.green,t.blue][i])}" title="${esc(t.channelResetHint)}"><input type="number" id="color${channel}Number" class="channel-number" min="0" max="255" step="1" inputmode="numeric" aria-label="${esc([t.red,t.green,t.blue][i])}"><output id="color${channel}Value" class="sr-only" for="color${channel}"></output></div>`).join('')}<p id="colorEditorStatus" class="note save-status" role="status" aria-live="polite">${t.autosave}</p><div class="color-editor-actions"><button type="button" id="colorDefault" class="text-button">${t.defaultColor}</button><button type="button" id="colorEyeDropper" class="text-button" hidden>${t.eyedropper}</button></div></section>`;
}
function effectiveColors(cfg){const dark=cfg.theme==='system'?(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches??true):cfg.theme!=='light';return {...C.palette(cfg.theme,dark),...cfg.colorOverrides};}
const LIGHT_ACCENTS={healthy:'#08774e',caution:'#905300',critical:'#b52232',boost:'#006985',ultra:'#6633b8',work:'#2057a2',personal:'#983b6c'};
const DARK_ACCENTS={healthy:'#54d89b',caution:'#ffc46b',critical:'#ff8585',boost:'#56d9fa',ultra:'#c6a5ff',work:'#91baff',personal:'#f3a5cc'};
const accentCSS=palette=>Object.entries(palette).map(([role,hex])=>'--accent-'+role+':'+hex).join(';');
function paintColors(cfg){
  const dark=cfg.theme==='system'?(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches??true):cfg.theme!=='light';
  const palette=dark?DARK_ACCENTS:LIGHT_ACCENTS;
  const accents={ring:cfg.adaptiveColors?palette.healthy:null,warning:palette.caution,critical:palette.critical};
  return Object.fromEntries(Object.entries(effectiveColors(cfg)).map(([key,value])=>
    [key,Object.hasOwn(accents,key)?cfg.colorOverrides?.[key]??accents[key]??value:C.gray(value)]));
}
function animateValue(node){
  if(!node?.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  node.animate([{opacity:.62,translate:'0 1.5px'},{opacity:1,translate:'0 0'}],{duration:180,easing:'ease-out'});
}
function windowModel(w,state={},cfg={}){
  const info=C.badge(state,Date.now(),cfg),m=windowMetric(w,cfg),progress=m.value,tone=w?C.limitTone(w.remaining,cfg):'normal';
  return {remaining:m.remaining,progress,offset:100-progress,percent:w?percent(progress,cfg.decimals??1):state.status==='switching'||state.status==='loading'?'…':'—',label:w?label(w):t[state.status]||t.empty,tag:w?shortTag(w):'',kind:w?.kind||'',tone,stale:info.stale,reset:w?countdown(w.resetAt):'',title:w?`${C.POOL} · ${modelLabel(state.usage)?modelLabel(state.usage)+' · ':''}${label(w)} · ${percent(progress,cfg.decimals??1)} ${m.unitText}\n${info.stale?t.stale:t.auto}\n${w.resetAt?dateTime(w.resetAt):''}`:t[state.status]||t.empty};
}
function speedLabel(speed){
  if(speed==='fast')return t.fast;
  if(speed==='standard')return t.standard;
  if(speed==='ultrafast')return 'Ultrafast';
  return '';
}
function effortName(key){return C.EFFORTS.includes(key)?key[0].toUpperCase()+key.slice(1):'';}
function modelLabel(usage){
  const {model,speed,effort}=C.modelInfo(usage);
  return [model,effortName(effort),speedLabel(speed)].filter(Boolean).join(' · ');
}
// Draw the indicator from a canonical rank only, never from untrusted labels.
function effortBadges(usage,hud=false){
  const {model,speed,effort}=C.modelInfo(usage);
  if(model===C.INSTANT)return hud?'':`<span class="speed-chip">${t.noCost}</span>`;
  const rank=C.EFFORTS.indexOf(effort)+1;
  const dots=Array.from({length:5},(_,i)=>`<i${i<rank?' class="on"':''}></i>`).join('');
  const rankLabel=effortName(effort)+' · '+rank+(ru?' из 5':' of 5');
  const tier=rank?`<span class="effort-chip" data-effort="${effort}" aria-label="${rankLabel}" title="${rankLabel}"><span class="tier-dots" aria-hidden="true">${dots}</span>${effortName(effort)}</span>`:'';
  const fast=speed==='fast';
  const speedText=fast?t.fast+' · '+t.speed:speedLabel(speed);
  const display=fast?(hud?'1.5x':(ru?'Скорость 1.5x':'1.5x speed')):speedText;
  const boost=speed&&(!hud||fast)?`<span class="speed-chip" data-speed="${speed}" title="${speedText}" aria-label="${speedText}">${fast?svg('bolt'):''}${display}</span>`:'';
  return tier+boost;
}
function tierRows(state,cfg={},now=Date.now()){
  if(!state||cfg.showPacing===false)return [];
  const forecast=C.tierForecast(state,now);
  return forecast.map(row=>{
    const measured=row.source==='measured';
    const rate=measured?((row.rate<.01?(ru?'<0,01':'<0.01'):new Intl.NumberFormat(language,{maximumFractionDigits:2}).format(row.rate))+' '+t.perHour):'';
    const w=state.usage.windows.find(w=>w.kind===row.kind);
    const span=measured&&row.beforeRefresh?row.endsAt-now:(w?.resetAt||now)-now;
    let eta='—',tone='unknown';
    if(row.source==='empty'){eta=ru?'0 мин':'0 min';tone='critical';}
    else if(measured){
      const minutes=Math.ceil(span/60000);
      const time=span<60000?'<1'+t.minutes:minutes<60?minutes+t.minutes:durationMs(minutes*60000);
      if(row.beforeRefresh&&span<=0)eta=ru?'Проверить':'Recheck';
      else eta=(row.beforeRefresh?'≈':'≥')+time;
      tone=!row.beforeRefresh?'healthy':span<=1800000?'critical':'caution';
    }
    const detail=measured?label(w)+' · '+rate:row.source==='empty'?t.paceDepleted:t.reviewing;
    return {...row,eta,tone,detail,rate};
  });
}
function tierHTML(state,cfg){
  const rows=tierRows(state,cfg);
  if(!rows.length)return '';
  const heading=ru?'На сколько хватит лимита':'Estimated runtime';
  const hint=rows.some(r=>r.source==='unknown')?(ru?'Для оценки нужно от 5 минут расхода на каждом уровне.':'Allow 5 min of usage per level for an estimate.'):'';
  const refresh=rows.some(r=>r.beforeRefresh===false)?(ru?'≥ хватит до обновления лимита.':'≥ lasts until refresh.'):'';
  const note=[hint,refresh].filter(Boolean).join(' ');
  return `<section class="tier-forecast" aria-label="${heading}"><span class="tier-heading">${heading}</span><div class="tier-list">${rows.map(r=>
    `<div class="tier-estimate" data-level="${r.effort}" data-tone="${r.tone}" ${r.active?'aria-current="true"':''} title="${esc(r.detail)}"><span>${effortName(r.effort)}</span><b>${esc(r.eta)}</b>${r.rate?`<small>${shortTag({kind:r.kind})} · ${esc(r.rate)}</small>`:''}</div>`
  ).join('')}</div>${note?`<small class="tier-note">${esc(note)}</small>`:''}</section>`;
}
function poolHTML(usage,compact=false,state=null,cfg={}){
  if(!usage)return '';
  const stale=state&&C.badge(state,Date.now()).stale;
  const {model}=C.modelInfo(usage);
  const chips=stale?'':effortBadges(usage);
  const modelRow=!stale&&(model||chips)?`<div class="model-row">${model?`<strong>${model}</strong>`:''}${chips}</div>`:'';
  const hint=model===C.INSTANT?(ru?'Лимиты Work / Codex / Excel показаны отдельно.':'Work / Codex / Excel limits are shown separately.'):t.note;
  return `<div class="pool-context${compact?' compact-context':''}">${modelRow}${tierHTML(state,cfg)}<span class="pool-note">${hint}</span></div>`;
}
function formatStatusSummary(state={},cfg={}){
  const usage=state?.usage;if(!usage?.windows?.length)return '';
  const info=C.badge(state,Date.now(),cfg),decimals=cfg?.decimals??1,showPace=cfg?.showPacing!==false;
  const head=`Limit Live · ${C.POOL}${usage.plan?' ('+usage.plan+')':''}${info.stale?' · '+t.stale:''}`;
  const rows=usage.windows.map(w=>{
    const m=windowMetric(w,cfg),reset=countdown(w.resetAt),pace=showPace?projected(w,state):null;
    return `${label(w)}: ${percent(m.value,decimals)} ${m.unitText}${reset?' · '+(reset===t.awaiting?reset:t.resetsIn+' '+reset):''}${pace?' · '+pace.text+(pace.rate?' · '+pace.source+' '+pace.rate:''):''}`;
  });
  const r=usage.resets;
  if(r){
    rows.push(`${t.bankedResets}: ${r.available}`);
    if(r.available>0)for(const credit of resetGroups(r,usage)){
      const at=credit.expiresAt;
      const deadline=at?`${t.expires} ${dateTime(at)} · ${at<=Date.now()?t.expired:t.expiresIn+' '+countdown(at)}`:t.noExpiry;
      rows.push(`${credit.title}${credit.count>1?' ×'+credit.count:''} · ${deadline}`);
    }
  }
  const tiers=tierRows(state,cfg).filter(r=>r.source!=='unknown').map(r=>effortName(r.effort)+' · '+r.eta+' · '+r.detail);
  return [head,info.stale?'':modelLabel(usage),t.note,...rows,...tiers,adviceText(state,cfg)].filter(Boolean).join('\n');
}
function orbModel(state={},cfg={}){return windowModel(C.selectWindows(state).primary,state,cfg);}
function secondaryOrbModel(state={},cfg={}){
  if(cfg.showFiveHour===false)return null;
  const secondary=C.selectWindows(state).secondary;
  return secondary?windowModel(secondary,state,cfg):null;
}
// Current official Codex status destination; the former /codex/settings/usage is retired.
const usageURL='https://chatgpt.com/settings/usage';
const dateFormats=new Map(),timeFormats=new Map();
function dateTime(at){
  let formatter=dateFormats.get(language);
  if(!formatter){formatter=new Intl.DateTimeFormat(language,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});dateFormats.set(language,formatter);}
  return formatter.format(at);
}
function shortTime(at){
  let formatter=timeFormats.get(language);
  if(!formatter){formatter=new Intl.DateTimeFormat(language,{hour:'2-digit',minute:'2-digit'});timeFormats.set(language,formatter);}
  return formatter.format(at);
}
function timeHTML(at){return `<time datetime="${new Date(at).toISOString()}">${esc(dateTime(at))}</time>`;}
function resetTitleFor(c,usage){
  const title=typeof c.title==='string'?c.title.trim():'';
  const full=title?C.fullCredit({title}):c.full;
  if(!full){
    if(title==='Weekly reset')return t.weeklyReset;
    if(title==='5-hour reset')return t.fiveHourReset;
    if(title==='Usage reset')return t.usageReset;
    return title||t.usageReset;
  }
  return usage&&!C.selectWindows({usage}).secondary?t.full:t.fullReset;
}
function resetGroups(resets,usage){
  const groups=new Map();
  for(const c of resets?.detailsKnown&&Array.isArray(resets.details)?resets.details:[]){
    const title=resetTitleFor(c,usage),expiresAt=Number.isFinite(c.expiresAt)&&C.expiryTone(c.expiresAt)!=='unknown'?c.expiresAt:null;
    const key=JSON.stringify([title,expiresAt]);
    if(groups.has(key))groups.get(key).count++;
    else groups.set(key,{title,expiresAt,count:1});
  }
  return [...groups.values()].sort((a,b)=>(a.expiresAt??Infinity)-(b.expiresAt??Infinity));
}
function resetCards(resets,compact=false,usage){
  const groups=resetGroups(resets,usage),note=compact?'tip-note':'banked-note';
  if(!groups.length)return `<p class="${note}">${t.detailsUnavailable}</p>`;
  const now=Date.now();
  const items=groups.map(c=>{
    const at=c.expiresAt,tone=C.expiryTone(at,now);
    const title=`${esc(c.title)}${c.count>1?` <span class="reset-multiple">×${c.count}</span>`:''}`;
    const remaining=tone==='expired'?t.expired:at?`${t.expiresIn} ${durationMs(at-now)}`:t.noExpiry;
    const expiry=`<small class="reset-expiry" data-tone="${tone}"><span class="deadline">${tone==='urgent'||tone==='soon'?svg('clock'):''}${compact||!at||tone==='expired'?esc(remaining):t.expiresIn+' '+clockHTML(at,now)}</span>${at?`<span class="use-by">${t.expires} ${timeHTML(at)}</span>`:''}</small>`;
    const body=`<span><strong>${title}</strong>${expiry}</span>`;
    const card=compact?`<div class="tip-credit">${body}</div>`:`<a class="reset-credit" href="${usageURL}" target="_blank" rel="noreferrer noopener" title="${esc(t.resetHint)}">${body}${svg('arrow')}</a>`;
    return `<li data-expiry="${tone}">${card}</li>`;
  }).join('');
  return `<ul class="${compact?'tip-credits':'banked-list'}">${items}</ul>${resets.details.length<resets.available?`<p class="${note}">${t.moreResetDetails}</p>`:''}`;
}
function lastResetHTML(){return `<div class="reset-history"><span title="${esc(t.lastResetHint)}">${t.lastReset}</span><span>${t.notProvided}</span></div>`;}
function resetsHTML(resets,stale=false,state=null,cfg={}){
  return `<section class="banked-resets"><div class="banked-heading"><span class="banked-title">${t.bankedResets}<strong class="banked-count" data-stale="${stale?'yes':'no'}">${resets?resets.available:'—'}</strong></span><a class="usage-button" href="${usageURL}" target="_blank" rel="noreferrer noopener" title="${esc(t.resetHint)}">${t.openUsage}${svg('arrow')}</a></div>${!resets?`<p class="banked-note">${t.resetUnknown}</p>`:resets.available===0?`<p class="banked-note">${t.noResets}</p>`:`${stale?`<p class="banked-note">${t.stale}</p>`:''}${resetCards(resets,false,state?.usage)}${adviceHTML(state,cfg)}`}<details class="reset-help"><summary>${t.resetHelp}</summary>${lastResetHTML()}<p class="banked-note">${t.speedHint}</p><p class="banked-note reset-route">${t.usageFallback}</p><p class="banked-note reset-history-hint">${t.historyRoute}</p></details></section>`;
}
function tooltipHTML(state={},cfg={}){
  const usage=state.usage,info=C.badge(state,Date.now(),cfg),adaptive=cfg?.adaptiveColors!==false,decimals=cfg?.decimals??1,showPace=cfg?.showPacing!==false;
  return `<div class="tip-heading"><strong>${C.POOL}</strong><span>${esc(usage?.plan||'')}</span></div>${poolHTML(usage,true,state,cfg)}${usage?usage.windows.map(w=>{
    const m=windowMetric(w,cfg),rawTone=C.limitTone(w.remaining,cfg),tone=adaptive?rawTone:'normal',chip=shortTag(w),pace=showPace?projected(w,state):null;
    const markLeft=pace?(m.usedMode?Math.round((100-pace.timeRemainingPercent)*10)/10:pace.timeRemainingPercent):0;
    const mark=Number.isFinite(markLeft)&&pace?`<div class="pace-mark" style="left:${markLeft}%" aria-hidden="true"></div>`:'';
    return `<section class="tip-window" data-tone="${tone}"><div class="tip-line"><span class="tip-name">${esc(label(w))}${alertMark(tone)}${chip?`<span class="tip-chip">${esc(chip)}</span>`:''}</span><strong>${esc(percent(m.value,decimals))} <small>${m.unitText}</small></strong></div><div class="tip-bar" aria-hidden="true"><div class="tip-bar-fill" style="width:${m.value}%"></div>${mark}</div><div class="tip-reset"><span>${t.resetsIn}</span><strong>${esc(countdown(w.resetAt)||'—')}</strong></div>${w.resetAt?`<div class="tip-date">${timeHTML(w.resetAt)}</div>`:''}${paceHTML(pace,true)}</section>`;
  }).join(''):`<p class="tip-empty">${esc(t[state.status]||t.empty)}</p>`}${usage?`<section class="tip-resets"><div class="tip-banked"><span>${t.bankedResets}</span><strong>${usage.resets?usage.resets.available:'—'}</strong></div>${!usage.resets?`<p class="tip-note">${t.resetUnknown}</p>`:usage.resets.available>0?resetCards(usage.resets,true,usage)+adviceHTML(state,cfg):`<p class="tip-note">${t.noResets}</p>`}</section>`:''}${state.error?`<p class="tip-empty">${esc(state.error)}</p>`:''}<div class="tip-footer" data-stale="${info.stale?'yes':'no'}"><span class="tip-status">${esc(usage?(info.stale?t.stale:t.fresh):t[state.status]||t.empty)}</span><div class="tip-footer-right"><time>${state.updatedAt?esc(t.checked+' '+shortTime(state.updatedAt)):''}</time>${usage?`<a class="tip-usage" href="${usageURL}" target="_blank" rel="noreferrer noopener">${t.openUsage}${svg('arrow')}</a>`:''}</div></div>`;
}
const styles=`
:host{all:initial}
:host,:root{--bg:#ffffff;--panel:#f5f5f5;--soft:#ebebeb;--soft-hover:#e0e0e0;--text:#171717;--muted:#565656;--line:#e2e2e2;--line-strong:#cccccc;--border-control:#828282;--track:#e4e4e4;--fill:#171717;--live:#404040;--live-bg:rgba(64,64,64,.12);--warning:#505050;--warning-bg:rgba(80,80,80,.09);--danger:#171717;--danger-bg:rgba(23,23,23,.09);--rim:rgba(0,0,0,.1);--tag-bg:#f4f4f4;--tag-text:#404040;--tag-border:rgba(0,0,0,.14);--shadow-sm:0 1px 2px rgba(0,0,0,.06);--shadow-md:0 10px 28px rgba(0,0,0,.14);--nav-shadow:0 4px 10px -4px rgba(0,0,0,.1);--ease-out:cubic-bezier(.22,1,.36,1);--focus-ring:color-mix(in srgb,var(--fill) 18%,transparent);color-scheme:light;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:13px;line-height:1.45;color:var(--text);font-synthesis:none;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
:host([data-theme=dark]),:root[data-theme=dark]{--bg:#141414;--panel:#1c1c1c;--soft:#262626;--soft-hover:#303030;--text:#f2f2f2;--muted:#aeaeae;--line:#2c2c2c;--line-strong:#3d3d3d;--border-control:#787878;--track:#303030;--fill:#f2f2f2;--live:#d4d4d4;--live-bg:rgba(212,212,212,.14);--warning:#c6c6c6;--warning-bg:rgba(198,198,198,.12);--danger:#ffffff;--danger-bg:rgba(255,255,255,.12);--rim:rgba(255,255,255,.11);--tag-bg:#1c1c1c;--tag-text:#b8b8b8;--tag-border:rgba(255,255,255,.14);--shadow-sm:0 1px 3px rgba(0,0,0,.35);--shadow-md:0 12px 32px rgba(0,0,0,.52);--nav-shadow:0 4px 12px -4px rgba(0,0,0,.42);color-scheme:dark}
@media(prefers-color-scheme:dark){:host([data-theme=system]),:root[data-theme=system]{--bg:#141414;--panel:#1c1c1c;--soft:#262626;--soft-hover:#303030;--text:#f2f2f2;--muted:#aeaeae;--line:#2c2c2c;--line-strong:#3d3d3d;--border-control:#787878;--track:#303030;--fill:#f2f2f2;--live:#d4d4d4;--live-bg:rgba(212,212,212,.14);--warning:#c6c6c6;--warning-bg:rgba(198,198,198,.12);--danger:#ffffff;--danger-bg:rgba(255,255,255,.12);--rim:rgba(255,255,255,.11);--tag-bg:#1c1c1c;--tag-text:#b8b8b8;--tag-border:rgba(255,255,255,.14);--shadow-sm:0 1px 3px rgba(0,0,0,.35);--shadow-md:0 12px 32px rgba(0,0,0,.52);--nav-shadow:0 4px 12px -4px rgba(0,0,0,.42);color-scheme:dark}}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0}button,input,select,textarea{font:inherit;color:inherit}button,a,select,input,textarea{-webkit-tap-highlight-color:transparent}button{border:0;background:none;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,color .14s ease,box-shadow .16s ease,transform .14s var(--ease-out)}button:disabled{cursor:default;opacity:.42}button:hover:not(:disabled){background:var(--soft)}button:active:not(:disabled){transform:scale(.975)}a{color:inherit;text-decoration:none;transition:background-color .14s ease,border-color .14s ease,color .14s ease,box-shadow .16s ease,transform .14s var(--ease-out)}a:hover{text-decoration:underline;text-underline-offset:3px}button:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid var(--fill);outline-offset:2px}.color-control .hex:focus-visible,.number-control input:focus-visible,.channel-number:focus-visible,.json-box:focus-visible{box-shadow:0 0 0 3px var(--focus-ring)}svg{vertical-align:middle;flex-shrink:0}::selection{color:var(--bg);background:var(--fill)}[aria-invalid=true]{border-color:var(--danger)!important;box-shadow:0 0 0 2px var(--danger-bg)}
.popup-body{width:400px;max-width:100vw;min-width:280px;max-height:min(600px,100dvh);overflow:hidden;background:var(--bg)}#app{display:flex;flex-direction:column;max-height:min(600px,100dvh);min-height:0}.popup-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 16px 8px;flex:none}.brand{display:flex;align-items:center;gap:10px;min-width:0}.brand-mark{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:var(--panel);border:1px solid var(--line);color:var(--text);box-shadow:var(--shadow-sm);transition:border-color .16s ease,box-shadow .16s ease}.brand-copy{display:flex;flex-direction:column;gap:1px;min-width:0}.brand-title,.brand-copy>strong{margin:0;font-size:15px;font-weight:650;letter-spacing:-.025em;line-height:1.25}.brand-copy small{font-size:11px;color:var(--muted);letter-spacing:.005em}.plan{font-size:11px;font-weight:550;line-height:1.35;padding:3px 9px;background:var(--panel);border:1px solid var(--line);border-radius:999px;max-width:124px;overflow-wrap:anywhere;text-transform:capitalize;color:var(--muted)}
.popup-tabs{display:flex;gap:3px;padding:3px;background:var(--panel);border:1px solid var(--line);border-radius:10px;margin:0 16px 8px;flex:none}.popup-tabs button{display:flex;align-items:center;justify-content:center;gap:6px;flex:1;min-height:31px;border-radius:7px;color:var(--muted);font-size:13px;font-weight:550;border:1px solid transparent}.popup-tabs button:hover:not(:disabled){color:var(--text);background:color-mix(in srgb,var(--soft) 68%,transparent)}.popup-tabs button[aria-selected=true]{background:var(--soft);border-color:var(--line-strong);color:var(--text);box-shadow:var(--shadow-sm)}.popup-tabs button[aria-selected=true]:hover:not(:disabled){background:var(--soft-hover)}.popup-tabs svg{width:15px;height:15px;transition:transform .24s var(--ease-out)}.popup-tabs button:hover:not(:disabled) svg{transform:rotate(28deg)}.popup-tabs button[aria-selected=true] svg{transform:rotate(45deg)}.popup-view{position:relative;flex:1 1 auto;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:0 16px 10px;min-height:0;scroll-padding-top:52px;scrollbar-width:thin;scrollbar-color:var(--line-strong) transparent}.popup-view:not([hidden]),.settings-group:not([hidden]){animation:panelIn .16s var(--ease-out)}.popup-error{margin:0 16px 10px;padding:8px 11px;border-radius:9px;background:var(--warning-bg);border:1px solid color-mix(in srgb,var(--warning) 32%,transparent);color:var(--warning);font-size:12px;font-weight:500;line-height:1.4;overflow-wrap:anywhere;flex:none}.popup-error:not(:empty){animation:panelIn .16s var(--ease-out)}.popup-error:empty{display:none;margin:0;padding:0}
.quota-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch}.quota-grid>.quota,.quota-grid>.quota+.quota{margin-top:0;display:flex;flex-direction:column;justify-content:space-between;padding:9px 11px}.quota-grid>.quota .quota-value{justify-content:flex-start;margin-top:4px;gap:5px}.quota-grid>.quota .quota-value strong{font-size:25px;letter-spacing:-.04em}.quota-grid>.quota .track{height:5px;margin-top:7px}.quota-grid>.quota .reset{margin-top:6px;font-size:11px;flex-wrap:wrap;gap:2px 6px}.quota-grid>.quota .reset strong{white-space:nowrap}.quota-grid>.quota .reset-date{font-size:10px;text-align:left;margin-top:1px}.quota{padding:11px 13px;background:var(--panel);border:1px solid var(--line);border-radius:12px;transition:border-color .16s ease,box-shadow .16s ease}.quota:hover{border-color:var(--line-strong);box-shadow:var(--shadow-sm)}.quota[data-tone=warning]{border-color:color-mix(in srgb,var(--warning) 38%,var(--line));background:color-mix(in srgb,var(--warning) 7%,var(--panel))}.quota[data-tone=warning]:hover{border-color:color-mix(in srgb,var(--warning) 60%,var(--line))}.quota[data-tone=danger]{border-color:color-mix(in srgb,var(--danger) 42%,var(--line));background:color-mix(in srgb,var(--danger) 8%,var(--panel))}.quota[data-tone=danger]:hover{border-color:color-mix(in srgb,var(--danger) 64%,var(--line))}.quota+.quota{margin-top:8px}.quota-line{display:flex;align-items:center;justify-content:space-between;gap:8px}.quota-name{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;letter-spacing:-.01em;overflow-wrap:anywhere;min-width:0}.quota-chip,.tip-chip{display:inline-flex;align-items:center;justify-content:center;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:650;letter-spacing:.02em;line-height:1.35;background:var(--soft);border:1px solid var(--line);color:var(--muted);white-space:nowrap;flex-shrink:0}.quota[data-tone=warning] .quota-chip{color:var(--warning);border-color:color-mix(in srgb,var(--warning) 35%,var(--line));background:var(--warning-bg)}.quota[data-tone=danger] .quota-chip{color:var(--danger);border-color:color-mix(in srgb,var(--danger) 38%,var(--line));background:var(--danger-bg)}.quota-value{display:flex;align-items:baseline;justify-content:flex-end;gap:6px;flex-wrap:wrap}.quota-value strong{font-size:32px;letter-spacing:-.045em;line-height:1.05;font-weight:680;font-variant-numeric:tabular-nums}.quota-value small{font-size:12px;color:var(--muted)}.track{position:relative;height:6px;margin-top:11px;border-radius:999px;background:var(--track);overflow:hidden}.fill{height:100%;border-radius:inherit;background:var(--fill);transition:width .28s var(--ease-out),background-color .2s ease}.fill.warning{background:var(--warning)}.fill.danger{background:var(--danger)}.pace-mark{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--bg);opacity:.78;pointer-events:none}.pace-line,.tip-pace{margin-top:3px;font-size:10.5px;color:var(--muted);font-variant-numeric:tabular-nums}.pace-line[data-pace=fast],.tip-pace[data-pace=fast]{color:var(--warning);font-weight:550}.pace-line[data-pace=ahead],.tip-pace[data-pace=ahead]{color:var(--live)}.reset{display:flex;align-items:baseline;justify-content:space-between;gap:6px;margin-top:10px;font-size:12px;color:var(--muted)}.reset strong{color:var(--text);font-weight:550;font-variant-numeric:tabular-nums;text-align:right}.reset-date{font-size:11px;color:var(--muted);text-align:right;margin-top:2px;overflow-wrap:anywhere}.quota.secondary{padding:11px 13px}.secondary .quota-value strong{font-size:24px}.secondary .track{height:5px;margin-top:8px}.secondary .reset{margin-top:8px}.additional{margin-top:9px}.additional:empty{display:none}.additional summary{font-size:12px;font-weight:500;min-height:30px;color:var(--muted);cursor:pointer;display:flex;align-items:center;gap:5px;border-radius:6px;padding:0 4px;transition:color .14s ease,background-color .14s ease,transform .12s var(--ease-out)}.additional summary:hover{color:var(--text);background:var(--panel)}.additional summary:active{transform:scale(.99)}.additional h2,.additional h4{font-size:12px;font-weight:600;margin:8px 0 5px;color:var(--muted)}.empty{display:flex;align-items:center;justify-content:center;gap:8px;min-height:92px;padding:18px 16px;border-radius:12px;background:var(--panel);border:1px dashed var(--line-strong);color:var(--muted);font-size:13px;text-align:center;margin:0;line-height:1.45}.empty[data-state=loading]:before,.empty[data-state=error]:before{content:'';width:7px;height:7px;border-radius:50%;flex-shrink:0}.empty[data-state=loading]:before{background:var(--fill);animation:limitPulse 1.2s ease-in-out 3}.empty[data-state=error]{border-style:solid;border-color:color-mix(in srgb,var(--warning) 32%,var(--line));background:var(--warning-bg);color:var(--warning)}.empty[data-state=error]:before{background:var(--warning)}
@keyframes limitPulse{0%,100%{opacity:.25;transform:scale(.85)}50%{opacity:1;transform:scale(1.1)}}
@keyframes panelIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@keyframes editorIn{from{opacity:0;transform:translateY(-4px) scale(.985)}to{opacity:1;transform:none}}
@keyframes spinOnce{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes criticalGlow{0%,100%{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ring-color) 55%,transparent),0 0 0 0 color-mix(in srgb,var(--ring-color) 38%,transparent),0 6px 18px rgba(0,0,0,.36)}50%{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ring-color) 75%,transparent),0 0 0 5px color-mix(in srgb,var(--ring-color) 16%,transparent),0 6px 18px rgba(0,0,0,.36)}}
.banked-resets{padding-top:9px;margin-top:9px;border-top:1px solid var(--line)}.banked-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.banked-title{display:flex;align-items:center;gap:7px;font-weight:600;letter-spacing:-.01em;min-width:0}.banked-count{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 6px;border-radius:999px;font-size:11px;font-weight:650;background:var(--soft);border:1px solid var(--line);font-variant-numeric:tabular-nums}.banked-count[data-stale=yes]{color:var(--muted)}.usage-button{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:26px;border-radius:7px;padding:3px 8px;font-size:12px;font-weight:500;color:var(--muted);background:var(--panel);border:1px solid var(--line);white-space:nowrap}.usage-button svg{width:13px;height:13px;transition:transform .16s var(--ease-out)}.usage-button:hover{background:var(--soft);border-color:var(--line-strong);color:var(--text);box-shadow:var(--shadow-sm);text-decoration:none}.usage-button:active{transform:translateY(1px) scale(.98)}.usage-button:hover svg{transform:translateX(2px)}.banked-list,.tip-credits{list-style:none;padding:0;margin:6px 0 0}.banked-list li+li{margin-top:5px}.reset-credit{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:var(--panel);border:1px solid var(--line)}.reset-credit>span{min-width:0}.reset-credit strong{display:block;font-size:12.5px;line-height:1.3;font-weight:600;overflow-wrap:anywhere}.reset-credit>svg{width:14px;height:14px;color:var(--muted);transition:transform .16s var(--ease-out),color .14s ease}.reset-credit:hover{background:var(--soft);border-color:var(--line-strong);box-shadow:var(--shadow-sm);transform:translateY(-1px);text-decoration:none}.reset-credit:active{transform:translateY(0) scale(.99)}.reset-credit:hover>svg{color:var(--text);transform:translateX(2px)}.reset-expiry{display:flex;flex-direction:column;gap:1px;margin-top:2px;line-height:1.35;font-size:11.5px;color:var(--muted)}.reset-expiry time{overflow-wrap:anywhere;color:var(--text);font-variant-numeric:tabular-nums}.reset-expiry[data-tone=soon]>span,.reset-expiry[data-tone=expired]>span{color:var(--warning);font-weight:600}.reset-multiple{white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--muted);font-weight:550}.banked-note{font-size:12px;line-height:1.45;color:var(--muted);margin:5px 0 0}.reset-help{margin-top:4px}.reset-help>summary{cursor:pointer;list-style:none;font-size:11px;color:var(--muted);min-height:24px;display:inline-flex;align-items:center;gap:5px;padding:0 6px 0 2px;border-radius:6px;transition:color .14s ease,background-color .14s ease,transform .12s var(--ease-out)}.reset-help>summary:hover{color:var(--text);background:var(--panel)}.reset-help>summary:active{transform:scale(.98)}.reset-help>summary::-webkit-details-marker{display:none}.reset-help>summary:before{content:'›';font-size:15px;line-height:1;transition:transform .18s var(--ease-out)}.reset-help[open]>summary:before{transform:rotate(90deg)}.reset-help[open] .reset-history,.reset-help[open] .banked-note{animation:panelIn .15s var(--ease-out)}.reset-help .banked-note{font-size:11px;margin:5px 0}.reset-history{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;font-size:11px;color:var(--muted);margin-top:4px;padding:6px 8px;border-radius:7px;background:var(--panel);border:1px solid var(--line)}
.display-controls{border-top:1px solid var(--line);padding-top:9px;margin-top:9px}.control-heading{font-size:12px;font-weight:600;letter-spacing:-.005em;margin:0 0 6px}.segments{display:flex;flex-wrap:wrap;gap:3px;border-radius:10px;padding:3px;background:var(--panel);border:1px solid var(--line)}.segments button{flex:1;min-width:max-content;min-height:29px;padding:4px 6px;border-radius:7px;font-size:12px;line-height:1.35;color:var(--muted);white-space:nowrap;border:1px solid transparent}.segments.compact-segments button{font-size:11.5px;padding:4px 3px}.segments button:hover:not(:disabled){color:var(--text);background:color-mix(in srgb,var(--soft) 68%,transparent)}.segments button[aria-pressed=true],.segments button[aria-checked=true]{background:var(--soft);border-color:var(--line-strong);color:var(--text);font-weight:600;box-shadow:var(--shadow-sm)}.segments button[aria-pressed=true]:hover:not(:disabled),.segments button[aria-checked=true]:hover:not(:disabled){background:var(--soft-hover)}.size-control{margin-top:7px}.size-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:var(--muted)}.size-heading label{color:var(--text);font-weight:500}.slider-right{display:inline-flex;align-items:center;gap:5px;min-width:0}.number-control{display:inline-flex;align-items:center;gap:4px;color:var(--muted);font-size:12px;min-width:0;border:1px solid var(--border-control);border-radius:7px;background:var(--panel);padding-right:6px;transition:border-color .14s ease,box-shadow .14s ease}.number-control:hover{border-color:var(--text)}.number-control:focus-within{border-color:var(--fill);box-shadow:0 0 0 2px var(--focus-ring)}.number-control input{width:52px;min-height:26px;text-align:right;padding:3px 5px;border:0;border-radius:6px 0 0 6px;background:transparent;color:var(--text);font:inherit;font-variant-numeric:tabular-nums;outline:none}.number-control>span{font-size:11px;white-space:nowrap}.reset-chip{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:1px solid var(--line);background:var(--panel);color:var(--muted);flex-shrink:0}.reset-chip svg{width:13px;height:13px}.reset-chip:hover:not(:disabled){color:var(--text);background:var(--soft);border-color:var(--border-control)}.reset-chip:disabled{opacity:.3;border-color:transparent;background:transparent}.extended-badge,.custom-badge{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:600;background:var(--soft);border:1px solid var(--line-strong);color:var(--text);white-space:nowrap}.size-extents{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:1px;font-variant-numeric:tabular-nums}input[type=range]{appearance:none;display:block;width:100%;height:25px;margin:4px 0 0;background:transparent;accent-color:var(--fill);cursor:pointer;touch-action:pan-y}input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:999px;background:var(--track);transition:background-color .14s ease}input[type=range]:hover::-webkit-slider-runnable-track{background:var(--line-strong)}input[type=range]::-webkit-slider-thumb{appearance:none;height:15px;width:15px;border:2px solid var(--bg);background:var(--fill);border-radius:50%;margin-top:-5px;box-shadow:var(--shadow-sm);transition:transform .14s var(--ease-out),box-shadow .16s ease}input[type=range]:hover::-webkit-slider-thumb{transform:scale(1.14);box-shadow:0 0 0 4px var(--focus-ring),var(--shadow-sm)}input[type=range]:active::-webkit-slider-thumb{transform:scale(1.04);box-shadow:0 0 0 6px var(--focus-ring),var(--shadow-sm)}input[type=range]:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 4px var(--focus-ring),var(--shadow-sm)}.mode-hint{margin:7px 0 0}.footer{display:flex;align-items:center;flex-wrap:wrap;gap:6px;border-top:1px solid var(--line);padding-top:8px;margin-top:8px;font-size:11px;color:var(--muted)}.status{display:flex;align-items:center;gap:7px;min-width:0}.status:before{content:'';width:6px;height:6px;border-radius:50%;background:var(--live);box-shadow:0 0 0 3px var(--live-bg);flex-shrink:0}.status[data-stale=yes]:before{background:var(--warning);box-shadow:0 0 0 3px var(--warning-bg)}.version{font-variant-numeric:tabular-nums;white-space:nowrap}.refresh-button,.copy-button{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:1px solid var(--line);background:var(--panel);color:var(--muted)}.refresh-button:hover:not(:disabled),.copy-button:hover:not(:disabled){color:var(--text);background:var(--soft);border-color:var(--border-control)}.refresh-button svg,.copy-button svg{width:13px;height:13px}.refresh-button[data-busy=yes] svg{animation:spinOnce .7s linear infinite}.copy-button[data-copied=yes]{color:var(--live);border-color:color-mix(in srgb,var(--live) 45%,var(--line))}.open-link{display:inline-flex;align-items:center;gap:4px;min-height:26px;margin-left:auto;padding:3px 6px;border-radius:6px;white-space:nowrap;font-weight:500}.open-link:hover{background:var(--panel);color:var(--text);text-decoration:none}.open-link:active{transform:scale(.97)}.open-link svg{width:12px;height:12px;transition:transform .16s var(--ease-out)}.open-link:hover svg{transform:translateX(2px)}.note{font-size:12px;color:var(--muted);line-height:1.45;margin:8px 0}.micro-hint{font-size:11px;margin:6px 0 0}.pin-note{font-size:11px;padding:8px 10px;border-radius:8px;background:var(--panel);border:1px solid var(--line)}
.preferences{margin:0;padding:0}.preferences *{scroll-margin-top:52px}.settings-nav{position:sticky;top:0;z-index:4;display:flex;gap:2px;padding:3px;border-radius:10px;background:var(--panel);border:1px solid var(--line);box-shadow:0 -10px 0 4px var(--bg),var(--nav-shadow);overflow-x:auto;scrollbar-width:none}.settings-nav::-webkit-scrollbar{display:none}.settings-nav button{flex:1 1 auto;padding:6px 4px;min-height:32px;font-size:11.5px;border-radius:7px;color:var(--muted);border:1px solid transparent;white-space:nowrap}.settings-nav button:hover:not(:disabled){color:var(--text);background:color-mix(in srgb,var(--soft) 68%,transparent)}.settings-nav button[aria-selected=true]{background:var(--soft);border-color:var(--line-strong);color:var(--text);font-weight:600;box-shadow:var(--shadow-sm)}.settings-nav button[aria-selected=true]:hover:not(:disabled){background:var(--soft-hover)}.settings-title{font-size:14px;font-weight:650;letter-spacing:-.015em;margin:13px 0 9px}.control-block{display:flex;flex-direction:column;gap:5px;margin:8px 0}.control-label{font-size:12px;font-weight:500;color:var(--muted)}.settings-split{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px}.settings-split .control-block{margin:4px 0}.slider-stack{display:flex;flex-direction:column;gap:8px;margin-top:8px}.slider-field{display:flex;flex-direction:column;gap:2px}.slider-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.slider-head label{margin:0;min-height:0;font-size:12.5px;font-weight:500;color:var(--text)}.slider-field .number-control input{width:48px;min-height:25px;padding:2px 5px;font-size:12px}.field-range{margin:2px 0 0!important;height:25px!important}.preferences label{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;min-height:35px;margin:4px 0}.field-group{margin-top:13px;padding-top:11px;border-top:1px solid var(--line)}.field-group h3{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:600;margin:0 0 6px}.check-row{cursor:pointer;border-radius:8px;padding:0 6px;margin:3px -6px;transition:background-color .14s ease}.check-row:hover{background:color-mix(in srgb,var(--panel) 80%,var(--soft))}.check-row input{appearance:none;position:relative;width:34px;height:20px;border-radius:999px;border:1px solid var(--border-control);background:var(--track);margin:0;flex-shrink:0;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease}.check-row:hover input:not(:checked){border-color:var(--text)}.check-row:hover input:checked{filter:brightness(1.08)}.check-row input:before{content:'';position:absolute;width:14px;height:14px;top:2px;left:2px;border-radius:50%;background:var(--muted);box-shadow:var(--shadow-sm);transition:transform .18s var(--ease-out),background-color .15s ease}.check-row input:active:before{transform:scale(.92)}.check-row input:checked{background:var(--fill);border-color:var(--fill)}.check-row input:checked:before{transform:translateX(14px);background:var(--bg)}.check-row input:checked:active:before{transform:translateX(14px) scale(.92)}.text-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:30px;padding:4px 9px;border-radius:7px;color:var(--muted);font-size:12px;font-weight:500}.text-button:hover:not(:disabled){color:var(--text)}.text-button svg{width:14px;height:14px;transition:transform .16s var(--ease-out)}.reset-actions{border-top:1px solid var(--line);margin-top:10px;padding-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px}.maker-credit{display:inline-flex;align-items:center;min-height:26px;font-size:11px;color:var(--muted);white-space:nowrap;padding:3px 6px;border-radius:6px}.maker-credit:hover{color:var(--text);background:var(--panel);text-decoration:none}.appearance-preview{display:flex;align-items:center;gap:14px;margin-top:10px;padding:11px 13px;border-radius:12px;background:var(--panel);border:1px solid var(--line);transition:border-color .16s ease}.appearance-preview:hover{border-color:var(--line-strong)}.appearance-preview>div:last-child{display:flex;flex-direction:column;gap:2px;min-width:0}.appearance-preview>div:last-child strong{font-size:12px;font-weight:600}.appearance-preview small{font-size:11px;color:var(--muted)}.preview-cluster{display:flex;align-items:flex-end;gap:8px;flex-shrink:0}.preview-cluster[data-layout=column]{flex-direction:column;align-items:center;gap:8px}.preview-slot{display:flex;flex-direction:column;align-items:center;gap:4px}.preview-orb{position:relative;border-radius:50%;display:grid;place-items:center;flex-shrink:0;box-shadow:inset 0 0 0 1px var(--rim),var(--shadow-sm);transition:transform .18s var(--ease-out),box-shadow .18s ease}.preview-orb[data-tone=warning],.preview-orb[data-tone=critical]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--preview-ring) 45%,transparent),0 0 10px -2px color-mix(in srgb,var(--preview-ring) 32%,transparent),var(--shadow-sm)}.appearance-preview:hover .preview-orb{transform:scale(1.04)}.preview-orb svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;shape-rendering:geometricPrecision}.preview-orb strong{font-size:var(--preview-font,16px);font-weight:var(--preview-weight,700);line-height:1;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.preview-tag{padding:1px 5px;border-radius:999px;font-size:8.5px;font-weight:650;line-height:1.25;background:var(--tag-bg);color:var(--tag-text);border:1px solid var(--tag-border);white-space:nowrap}.preview-slot[data-tone=warning] .preview-tag,.preview-slot[data-tone=critical] .preview-tag{color:var(--preview-ring);border-color:color-mix(in srgb,var(--preview-ring) 45%,var(--tag-border))}
.preset-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:4px}.preset-bar .presets{flex:1;margin-top:0}.color-item .color-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:38px}.color-item .color-row label{min-width:0;flex:1;margin:0;font-size:13px;min-height:0}.color-control{display:flex;align-items:center;gap:5px}.color-control .hex{width:78px;min-height:28px;border:1px solid var(--border-control);border-radius:7px;background:var(--panel);color:var(--text);font:12px ui-monospace,SFMono-Regular,monospace;padding:4px 6px;transition:border-color .14s ease,box-shadow .14s ease}.color-control .hex:hover{border-color:var(--text)}.color-swatch,.color-sample{background:var(--swatch)!important;border:1px solid var(--border-control);border-radius:7px;width:28px;height:28px;flex-shrink:0;transition:transform .14s var(--ease-out),box-shadow .16s ease,border-color .14s ease}.color-swatch[aria-expanded=true]{outline:2px solid var(--text);outline-offset:2px}.color-swatch:hover,.color-sample:hover{transform:scale(1.08);box-shadow:0 2px 8px rgba(0,0,0,.22),inset 0 0 0 1.5px rgba(255,255,255,.4)}.color-swatch:active,.color-sample:active{transform:scale(.94)}.color-editor{border:1px solid var(--line-strong);background:var(--panel);border-radius:10px;padding:11px;margin:5px 0 9px;box-shadow:var(--shadow-sm);scroll-margin:52px 0 12px}.color-editor:not([hidden]){animation:editorIn .16s var(--ease-out)}.color-editor-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.done-button{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);background:var(--soft);padding:5px 9px;border-radius:7px;font-size:12px;font-weight:550;min-height:30px}.done-button:hover:not(:disabled){background:var(--soft-hover);border-color:var(--line-strong)}.done-button svg{width:12px;height:12px;transition:transform .18s var(--ease-out)}.done-button:hover:not(:disabled) svg{transform:rotate(90deg)}.color-preview{margin-top:9px;min-height:36px;display:flex;align-items:center;justify-content:center;gap:10px;border:1px solid var(--border-control);border-radius:7px;transition:background-color .12s ease,color .12s ease}.color-preview code{font-size:12px;font-weight:600;letter-spacing:.03em}.color-rgb-readout{font-size:11px;font-variant-numeric:tabular-nums}.color-samples{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:9px 0}.color-sample{width:100%;height:26px}.color-channel{display:grid;grid-template-columns:56px 1fr 48px;gap:8px;align-items:center;min-height:33px}.color-channel label{margin:0;font-size:12px;color:var(--muted);min-height:0}.color-channel input[type=range]{margin:0;min-width:0}.channel-number{width:48px;min-height:25px;text-align:right;padding:2px 5px;border:1px solid var(--border-control);border-radius:6px;background:var(--bg);color:var(--text);font-size:12px;font-variant-numeric:tabular-nums}.color-editor-actions{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px}.save-status{font-size:11px;min-height:16px;margin:10px 0 3px}.save-status[data-state=error]{color:var(--warning);font-weight:500}.contrast-hint{padding:8px 10px;border-radius:8px;background:var(--warning-bg);border:1px solid color-mix(in srgb,var(--warning) 30%,transparent);color:var(--warning)}.contrast-hint:empty{display:none;padding:0;border:0}.backup-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.backup-subactions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}.action-button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:4px 8px;border:1px solid var(--border-control);border-radius:8px;flex:1;background:var(--panel);font-size:12px;font-weight:550;white-space:nowrap}.action-button:hover:not(:disabled){background:var(--soft);border-color:var(--text);box-shadow:var(--shadow-sm);transform:translateY(-1px)}.action-button:active:not(:disabled){transform:translateY(0) scale(.985)}.action-button svg{width:14px;height:14px;transition:transform .16s var(--ease-out)}#exportSettings:hover:not(:disabled) svg{transform:translateY(1.5px)}#importSettings:hover:not(:disabled) svg{transform:translateY(-1.5px)}.backup-hint{margin:0}.json-panel{margin-top:8px}.json-box{width:100%;min-height:84px;padding:8px;border:1px solid var(--border-control);border-radius:8px;background:var(--panel);color:var(--text);font:11px/1.4 ui-monospace,SFMono-Regular,monospace;resize:vertical}.preset-card{display:flex;flex-direction:column;gap:4px}.preset-note{margin:0;font-size:11.5px}
:host([data-hidden=yes]){display:none!important}:host([data-collapsed=yes]) .orb-cluster{display:none}:host([data-collapsed=no]) .pill-cluster{display:none}.orb-cluster{display:flex;align-items:flex-end;gap:8px;max-width:calc(var(--viewport-w,100vw) - 24px);flex-wrap:wrap;justify-content:center}:host([data-layout=column]) .orb-cluster{flex-direction:column;align-items:center;gap:8px}.orb-slot{--slot-ring:var(--orb-ring,#ededed);display:flex;flex-direction:column;align-items:center;gap:4px}.orb-slot.slot-mini{--slot-ring:var(--mini-ring,var(--orb-ring,#ededed))}.pill-cluster{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}:host([data-layout=column]) .pill-cluster{flex-direction:column;align-items:flex-end;gap:6px}.orb{--orb-size:min(var(--diameter,50px),calc(var(--viewport-w,100vw) - 24px),calc(var(--viewport-h,100dvh) - 24px));--ring-color:var(--orb-ring,#ededed);--orb-ring-px:var(--ring-px,5px);--orb-text-factor:var(--text-factor,2.5);width:var(--orb-size);height:var(--orb-size);position:relative;border-radius:50%;background:var(--orb-bg,#181818);color:var(--orb-text,#f4f4f4);cursor:grab;touch-action:none;user-select:none;isolation:isolate;outline-offset:4px;box-shadow:inset 0 0 0 1px var(--rim);transition:transform .18s var(--ease-out),box-shadow .18s ease,filter .16s ease}.orb-mini{--orb-size:min(var(--mini-diameter,38px),calc(var(--viewport-w,100vw) - 24px),calc(var(--viewport-h,100dvh) - 24px));--ring-color:var(--mini-ring,var(--orb-ring,#ededed));--orb-ring-px:var(--mini-ring-px,4px);--orb-text-factor:var(--mini-text-factor,2.5)}.orb:hover,.pill-shell:hover{filter:brightness(1.06);transform:scale(1.045)}.orb:active,.pill-shell:active{cursor:grabbing;transform:scale(.96)}.orb:focus-visible,.pill-shell:focus-visible{outline:2px solid var(--ring-color);outline-offset:4px}.orb[data-shadow=yes],.pill-shell[data-shadow=yes]{box-shadow:inset 0 0 0 1px var(--rim),0 6px 18px rgba(0,0,0,.36),0 1px 3px rgba(0,0,0,.22)}.orb[data-shadow=yes]:hover,.pill-shell[data-shadow=yes]:hover{box-shadow:inset 0 0 0 1px var(--rim),0 9px 22px rgba(0,0,0,.42),0 2px 6px rgba(0,0,0,.26)}.orb[data-tone=warning],.orb[data-tone=critical],.pill-shell[data-tone=warning],.pill-shell[data-tone=critical]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ring-color) 42%,transparent),0 0 14px -3px color-mix(in srgb,var(--ring-color) 36%,transparent)}.orb[data-shadow=yes][data-tone=warning],.orb[data-shadow=yes][data-tone=critical],.pill-shell[data-shadow=yes][data-tone=warning],.pill-shell[data-shadow=yes][data-tone=critical]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ring-color) 42%,transparent),0 0 14px -3px color-mix(in srgb,var(--ring-color) 36%,transparent),0 6px 18px rgba(0,0,0,.36)}:host([data-dragging=yes]) .orb,:host([data-dragging=yes]) .pill-shell{transform:scale(1.03)}:host([data-dragging=yes]) .orb[data-shadow=yes],:host([data-dragging=yes]) .pill-shell[data-shadow=yes]{box-shadow:inset 0 0 0 1px var(--rim),0 12px 28px rgba(0,0,0,.46),0 2px 8px rgba(0,0,0,.3)}.orb-ring{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;shape-rendering:geometricPrecision}.ring-track,.ring-progress,.pill-ring-track,.pill-ring-progress{fill:none}.ring-track,.pill-ring-track{stroke:var(--orb-track,#353535)}.ring-progress,.pill-ring-progress{stroke:var(--ring-color,var(--orb-ring,#ededed));transition:stroke-dashoffset .28s var(--ease-out),stroke .2s ease,opacity .2s ease}.orb[data-stale=yes] .ring-progress,.pill-shell[data-stale=yes] .pill-ring-progress{opacity:.4}.orb-center{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;line-height:1}.orb-number{font-size:max(6px,min(calc(var(--orb-size)*var(--number-scale,.34)),calc((var(--orb-size) - var(--orb-ring-px,5px)*2 - 6px)/var(--orb-text-factor,2.5))));font-weight:var(--number-weight,700);letter-spacing:-.05em;white-space:nowrap;font-variant-numeric:tabular-nums}.orb-tag{padding:1px 6px;border-radius:999px;font-size:9px;font-weight:650;line-height:1.3;letter-spacing:.02em;background:var(--tag-bg,#1c1c1c);color:var(--tag-text,#b8b8b8);border:1px solid var(--tag-border,rgba(255,255,255,.14));box-shadow:0 2px 6px rgba(0,0,0,.28);pointer-events:none;white-space:nowrap;transition:color .2s ease,border-color .2s ease}.orb-slot[data-tone=warning] .orb-tag,.orb-slot[data-tone=critical] .orb-tag{color:var(--slot-ring);border-color:color-mix(in srgb,var(--slot-ring) 46%,var(--tag-border))}.pill-shell{--ring-color:var(--orb-ring,#ededed);position:relative;display:inline-flex;align-items:center;border-radius:999px;padding:0;background:var(--pill-bg,#202020);color:var(--pill-text,#d4d4d4);isolation:isolate;cursor:grab;touch-action:none;user-select:none;outline-offset:4px;max-width:calc(var(--viewport-w,100vw) - 24px);box-shadow:inset 0 0 0 1px var(--rim);transition:transform .18s var(--ease-out),box-shadow .18s ease,filter .16s ease}.pill-shell.pill-mini{--ring-color:var(--mini-ring,var(--orb-ring,#ededed))}.pill-shell .pill{position:relative;z-index:1;padding:9px 15px;min-width:100px;min-height:36px;border-radius:999px;font-size:13px;font-weight:var(--number-weight,700);line-height:1.4;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.pill-shell.pill-mini .pill{padding:7px 12px;min-width:68px;min-height:32px;font-size:12px}.pill-shell[data-tone=warning] .pill,.pill-shell[data-tone=critical] .pill{color:var(--ring-color)}.pill-shell .pill-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;shape-rendering:geometricPrecision}
@keyframes tipIn{from{opacity:0;transform:translateY(3px) scale(.985)}to{opacity:1;transform:none}}
.orb-tooltip{position:fixed;width:var(--tip-width,300px);max-width:calc(var(--viewport-w,100vw) - 24px);max-height:calc(var(--viewport-h,100dvh) - 24px);overflow:auto;background:var(--tip-bg,#202020);color:var(--tip-text,#ededed);border:1px solid var(--tip-border,#383838);border-radius:12px;box-shadow:var(--shadow-md);backdrop-filter:blur(12px);padding:13px;font-size:var(--tip-font,14px);line-height:1.4;cursor:default;user-select:text;z-index:1;scrollbar-width:thin;overscroll-behavior:contain;animation:tipIn .15s var(--ease-out)}.tip-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:max(12px,.86em);opacity:.78}.tip-heading strong{font-weight:600;letter-spacing:-.01em}.tip-heading>span{text-transform:capitalize;overflow-wrap:anywhere}.tip-window{padding-top:9px}.tip-window+.tip-window{border-top:1px solid var(--tip-border,#383838);margin-top:9px}.tip-line{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.tip-name{display:inline-flex;align-items:center;gap:6px;font-size:1em;font-weight:600;min-width:0}.tip-window[data-tone=warning] .tip-chip{color:var(--orb-warning,var(--warning));border-color:color-mix(in srgb,var(--orb-warning,var(--warning)) 42%,transparent);background:color-mix(in srgb,var(--orb-warning,var(--warning)) 12%,transparent)}.tip-window[data-tone=critical] .tip-chip{color:var(--orb-critical,var(--danger));border-color:color-mix(in srgb,var(--orb-critical,var(--danger)) 45%,transparent);background:color-mix(in srgb,var(--orb-critical,var(--danger)) 14%,transparent)}.tip-line strong{font-size:1.4em;line-height:1.2;letter-spacing:-.03em;font-weight:680;font-variant-numeric:tabular-nums;text-align:right}.tip-window[data-tone=warning] .tip-line strong{color:var(--orb-warning,var(--warning))}.tip-window[data-tone=critical] .tip-line strong{color:var(--orb-critical,var(--danger))}.tip-line small{display:inline;font-size:.58em;letter-spacing:normal;font-weight:400;opacity:.78;color:var(--tip-text,#ededed)}.tip-bar{position:relative;height:5px;margin-top:6px;border-radius:999px;background:color-mix(in srgb,var(--tip-text,#ededed) 14%,transparent);overflow:hidden}.tip-bar-fill{height:100%;border-radius:inherit;background:var(--orb-ring,var(--tip-text,#ededed));transition:width .24s var(--ease-out)}.tip-window[data-tone=warning] .tip-bar-fill{background:var(--orb-warning,var(--warning))}.tip-window[data-tone=critical] .tip-bar-fill{background:var(--orb-critical,var(--danger))}.tip-reset{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:max(12px,.86em);margin-top:6px}.tip-reset>span{opacity:.75}.tip-reset strong{font-weight:550;text-align:right;font-variant-numeric:tabular-nums}.tip-date{font-size:max(12px,.82em);margin-top:2px;text-align:right;opacity:.75;overflow-wrap:anywhere}.tip-resets{border-top:1px solid var(--tip-border,#383838);padding-top:9px;margin-top:9px}.tip-banked{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:.93em;font-weight:600}.tip-banked strong{font-variant-numeric:tabular-nums}.tip-credit strong{font-size:.93em;font-weight:550;overflow-wrap:anywhere}.tip-credits li+li{margin-top:7px;padding-top:7px;border-top:1px solid var(--tip-border,#383838)}.tip-credit .reset-expiry{font-size:max(12px,.86em);color:inherit}.tip-credit .reset-expiry>span{opacity:.75}.tip-credit .reset-expiry time{color:inherit}.tip-credit .reset-expiry[data-tone=soon]>span,.tip-credit .reset-expiry[data-tone=expired]>span{color:var(--orb-warning,var(--warning));opacity:1}.tip-note{font-size:max(12px,.86em);margin:5px 0 0;opacity:.75}.tip-footer{border-top:1px solid var(--tip-border,#383838);padding-top:8px;margin-top:9px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:max(12px,.82em)}.tip-status{display:inline-flex;align-items:center;gap:6px;opacity:.82}.tip-status:before{content:'';width:6px;height:6px;border-radius:50%;background:var(--live);flex-shrink:0}.tip-footer-right{display:inline-flex;align-items:center;gap:8px;margin-left:auto}.tip-footer time{white-space:nowrap;font-variant-numeric:tabular-nums;opacity:.76}.tip-usage{display:inline-flex;align-items:center;gap:3px;min-height:24px;padding:2px 6px;border-radius:6px;font-weight:550;opacity:.92;border:1px solid var(--tip-border,#383838);white-space:nowrap}.tip-usage:hover{background:color-mix(in srgb,var(--tip-text,#ededed) 10%,transparent);text-decoration:none;opacity:1}.tip-usage svg{width:12px;height:12px}.tip-footer[data-stale=yes] .tip-status{color:var(--warning);opacity:1;font-weight:600}.tip-footer[data-stale=yes] .tip-status:before{background:var(--warning)}.tip-empty{margin:8px 0}:host([data-dragging=yes]) .orb-tooltip{visibility:hidden}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
@media(max-width:360px){.popup-header{padding:10px 12px 7px}.popup-tabs{margin:0 12px 8px}.popup-error{margin:0 12px 8px}.popup-view{padding:0 12px 10px;scroll-padding-top:84px}.preferences *{scroll-margin-top:84px}.color-editor{scroll-margin:5px 0 12px}.quota-grid{grid-template-columns:1fr}.settings-split{grid-template-columns:1fr}.slider-head{flex-wrap:wrap;gap:4px 8px}.color-channel{grid-template-columns:54px 1fr 48px;gap:6px}.settings-nav{flex-wrap:wrap}.settings-nav button{padding:5px 6px;font-size:11px}}
/* Quota context and saved benefits share the same reading order on both surfaces. */
.pool-context{display:flex;flex-direction:column;gap:4px;padding-top:8px;font-size:12px;line-height:1.4;color:var(--muted)}
.model-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:var(--text);font-size:13px}
.model-row strong{font-weight:600;letter-spacing:-.01em}
.speed-chip,.alert-mark{display:inline-flex;align-items:center;justify-content:center;gap:3px;background:var(--soft);border:1px solid var(--line-strong);color:var(--text);border-radius:6px;padding:1px 5px;font-weight:600;font-size:11px;font-variant-numeric:tabular-nums}
.speed-chip svg,.deadline svg{width:13px;height:13px;stroke-width:1.9}
.alert-mark{font-size:11px;border-radius:50%;height:17px;min-width:17px;line-height:1;padding:0 3px}
[data-tone=danger] .alert-mark,[data-tone=critical] .alert-mark{background:var(--text);color:var(--bg);border-color:transparent}
.deadline{display:flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums}
[data-expiry=soon] .reset-credit,[data-expiry=soon] .tip-credit{border-color:var(--line-strong);background:var(--soft)}
[data-expiry=urgent] .reset-credit,[data-expiry=urgent] .tip-credit{border-color:var(--border-control);background:var(--soft)}
[data-expiry=urgent] .deadline{width:fit-content;border-radius:5px;padding:2px 6px;background:var(--fill);color:var(--bg);font-weight:600;margin:2px 0}
[data-expiry=expired] .deadline{font-weight:650;text-decoration:underline;text-underline-offset:2px}
.use-by{font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.compact-context{color:inherit;font-size:max(12px,.86em);padding-top:4px;gap:3px}
.compact-context>.model-row{color:inherit;font-size:1.07em}
.tip-credit{padding:6px 8px;border:1px solid var(--tip-border);border-radius:8px}
.tip-credit .reset-expiry>.deadline{opacity:1}
.tip-credits li+li{margin-top:5px;padding-top:0;border-top:0}
.brand-mark{color:#fafafa;background:#171717;border-color:#494949;flex-shrink:0}
.brand-mark svg{width:23px;height:23px;stroke-width:2}
.brand-copy small,.plan{font-size:12px}
.brand-copy,.plan,.quota-line,.reset,.appearance-preview,.preferences,.additional,.orb-tooltip,.banked-resets,.footer{overflow-wrap:anywhere}
.plan:empty{display:none}
.popup-tabs button[aria-selected=true],.segments button[aria-checked=true],.segments button[aria-pressed=true]{border-color:var(--border-control)}
.quota-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.quota-line,.tip-heading,.tip-line,.tip-reset,.tip-name,.tip-banked,.banked-heading,.size-heading,.slider-head,.color-row,.color-preview,.reset-actions,.tip-footer-right{flex-wrap:wrap}
.quota-grid>.quota .reset,.quota-grid>.quota .reset-date,.reset-date,.pace-line,.tip-pace,.quota-grid>.quota .quota-value small{font-size:12px}
.quota-grid>.quota .reset strong,.tip-footer time,.tip-usage,.action-button,.maker-credit,.usage-button{white-space:normal}
.quota-grid>.quota .quota-value strong{font-size:27px}
.quota-grid>.quota .quota-value{align-items:baseline;gap:2px 5px}
@supports(grid-template-rows:subgrid){
  .quota-grid>.quota,.quota-grid>.quota+.quota{display:grid;grid-template-rows:subgrid;grid-row:span 6;row-gap:0;grid-template-columns:minmax(0,1fr)}
  .quota-grid>.quota .pace-line{grid-row:6}
}
.quota-grid>.quota .reset-date{line-height:1.35}
.track,.tip-bar{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--fill) 26%,transparent)}
.tip-footer-right{max-width:100%}
.tip-heading strong,.tip-line strong,.tip-name,.tip-reset strong,.tip-usage,.tip-status,.tip-footer time,.quota-name,.quota-value,.reset strong{min-width:0;max-width:100%}
.tip-usage{border-color:var(--border-control)}
.tip-credit .reset-expiry>.use-by,.tip-note,.tip-status,.tip-footer time,.tip-date,.tip-reset>span,.tip-line small,.tip-heading{opacity:.9}
.orb-tooltip{font-size:min(var(--tip-font,14px),max(16px,calc((min(var(--tip-width,300px),var(--viewport-w,100vw)) - 40px)/5)));scroll-padding:8px}
.tip-line strong{margin-left:auto}
.tip-window[data-tone=critical] .tip-chip{background:var(--fill);color:var(--bg)}
.tip-window[data-tone=warning] .tip-chip{border-color:var(--border-control)}
.tip-window .tip-pace{font-size:max(12px,.86em)}
.tip-credit .reset-expiry[data-tone=urgent] .deadline{color:var(--bg)}
.tip-credit .reset-expiry .use-by{color:inherit}
:host{max-width:calc(var(--viewport-w,100vw) - 24px);width:max-content}
:host([data-dual=yes]){--fit-primary:calc(var(--viewport-w,100vw) - 32px - var(--mini-diameter,38px));--fit-height:calc(var(--viewport-h,100dvh) - 54px)}
:host([data-dual=yes][data-layout=column]){--fit-primary:calc(var(--viewport-w,100vw) - 24px);--fit-height:calc(var(--viewport-h,100dvh) - 84px - var(--mini-diameter,38px))}
.orb-primary{--orb-size:max(24px,min(var(--diameter,50px),var(--fit-primary,calc(var(--viewport-w,100vw) - 24px)),calc(var(--fit-height,calc(var(--viewport-h,100dvh) - 24px)) - var(--hud-reserve,0px))))}
.orb-number{font-size:max(6px,min(calc(var(--orb-size) * min(.42,var(--number-scale,.34))),calc((var(--orb-size) * var(--text-space,.8) - 3px) / var(--orb-text-factor,2.5))))}
.orb-mini{--text-space:var(--mini-text-space,.8)}
.orb,.pill-shell{transition:transform .17s var(--ease-out),box-shadow .17s ease,filter .16s ease,background-color .18s ease}
.orb[data-tone=critical] .orb-number,.pill-shell[data-tone=critical] .pill{text-decoration:underline;text-underline-offset:.1em;text-decoration-thickness:1px}
.orb-slot[data-tone=critical] .orb-tag{background:var(--tag-text);color:var(--tag-bg)}
.orb-slot[data-tone=warning] .orb-tag{border-style:dashed}
.pill-shell[data-tone=warning] .pill{font-style:italic}
.pill-cluster{max-width:calc(var(--viewport-w,100vw) - 24px)}
.pill-shell .pill{min-width:0;max-width:100%;text-align:center;cursor:pointer}
.pill:focus-visible{outline-offset:3px}
.orb-slot,.pill-shell{animation:widgetIn .2s var(--ease-out) both}
.slot-mini,.pill-mini{animation-delay:35ms}
@keyframes widgetIn{from{opacity:0;translate:0 3px}to{opacity:1;translate:0 0}}
@keyframes confirmIn{from{scale:.82;opacity:.5}to{scale:1;opacity:1}}
.copy-button[data-copied=yes] svg{animation:confirmIn .18s var(--ease-out)}
.orb[data-zero=yes][data-tone=critical],.pill-shell[data-zero=yes][data-tone=critical]{animation:criticalGlow 1.4s ease-in-out 2}
:host([data-dragging=yes]) .orb,:host([data-dragging=yes]) .pill-shell{transition:none;animation:none}
.settings-head{background:var(--bg);padding-bottom:5px}
.settings-head .settings-nav{position:static;overflow:visible;flex-wrap:wrap;gap:3px}
@media(min-height:501px){.settings-head{position:sticky;top:0;z-index:4;box-shadow:0 3px 4px -4px var(--rim)}}
@media(max-height:500px){#prefsHolder{scroll-padding-top:6px}}
.preferences .settings-title:not(.sr-only){margin:8px 0}
.preferences .field-group{margin-top:11px;padding-top:10px}
.preferences .field-group h3{letter-spacing:.01em;text-transform:none;font-weight:650;color:var(--text);font-size:13px}
.preferences .check-row{padding-inline:4px;margin:0}
.preferences .backup-actions,.preferences .backup-subactions{gap:6px}
.preferences .backup-actions>*{min-width:0;overflow-wrap:anywhere}
.preferences .transfer-feedback{display:flex;align-items:center;gap:6px}
.preferences .transfer-feedback .note{flex:1}
.preferences .transfer-feedback button{flex:none}
.preferences #backupStatus:empty{margin:0}
.preferences .preview-cluster{min-height:84px;gap:5px;align-items:center;justify-content:center}
.preferences .preview-cluster[data-shadow=no] .preview-orb{box-shadow:inset 0 0 0 1px var(--rim)}
.preferences .preview-tip-wrap{width:100%;align-items:center;min-height:70px;justify-content:center}
.preferences .preview-tooltip{display:flex;align-items:center;justify-content:space-between;gap:4px;max-width:100%;border:1px solid;border-radius:8px;padding:5px 8px;line-height:1.3}
.preferences .preview-tooltip b{font-variant-numeric:tabular-nums}
.preferences .preview-orb strong{white-space:nowrap;letter-spacing:-.04em}
.preferences #retrySave{width:100%}
.settings-nav button{flex:1 0 auto;min-height:32px;font-size:12px;padding:5px 6px}
.settings-nav button[aria-selected=true],.settings-nav button[aria-selected=true]:hover:not(:disabled){background:var(--fill);color:var(--bg);border-color:var(--fill);box-shadow:var(--shadow-sm)}
.settings-nav button:focus-visible,.segments button:focus-visible,.popup-tabs button:focus-visible{outline-offset:0}
.settings-nav button[aria-selected=true]:focus-visible{outline:2px solid var(--bg);outline-offset:-4px}
.segments button{min-width:0;flex:1 1 max-content;white-space:normal;overflow-wrap:anywhere}
.settings-split{grid-template-columns:repeat(2,minmax(0,1fr))}
.popup-view{scroll-padding-top:var(--tabs-size,84px)}
.preferences *{scroll-margin-top:5px}
.preferences .slider-head label,.preferences .color-row label,.preferences .color-channel label{margin:0;min-height:0}
.preferences .slider-head,.preferences .color-row{gap:4px 8px}
.preferences .slider-head label,.preferences .color-row label{flex:1 1 98px}
.check-row input{height:24px;width:38px}
.check-row input:before{width:16px;height:16px;inset:3px auto auto 3px}
input[type=range]::-webkit-slider-runnable-track{background:linear-gradient(to right,var(--fill) var(--level,0%),var(--track) var(--level,0%));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--fill) 40%,transparent)}
input[type=range]:hover::-webkit-slider-runnable-track{background:linear-gradient(to right,var(--fill) var(--level,0%),var(--line-strong) var(--level,0%))}
.number-control input,.slider-field .number-control input{width:68px;min-height:28px}
input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{appearance:none;margin:0}
.slider-right,.color-control{margin-left:auto}
.color-channel label{overflow-wrap:anywhere}
.color-channel .field-range,.color-channel input[type=range]{width:100%;min-width:24px}
.color-editor-actions,.color-editor-heading{flex-wrap:wrap}
.color-samples{grid-template-columns:repeat(6,minmax(24px,1fr))}
.appearance-preview{gap:10px;padding:9px 11px}
.appearance-preview>div:last-child strong,.control-label,.action-button,.text-button{font-size:13px}
.appearance-preview small,.save-status,.micro-hint,.field-group h3,.reset-help>summary,.footer,.maker-credit{font-size:12px}
.action-button{flex:1 1 120px}
.launcher{display:flex;justify-content:center;margin-top:8px}
.footer{gap:6px;border:0;padding:0;margin-top:7px}
.status{flex:1 1 auto}
.copy-button,.refresh-button{width:30px;height:30px;flex-shrink:0}
@media(max-width:385px){
  .quota-grid>.quota .quota-value small{flex-basis:100%}
  .settings-split{grid-template-columns:1fr}
  .settings-nav button{flex:1 1 28%;font-size:12px;padding:4px}
  .settings-nav button:nth-last-child(-n+2){flex-basis:42%}
  .plan{max-width:100px}
  .settings-nav{overflow:visible}
  .footer .open-link{margin-left:0}
}
@media(max-height:400px){
  .settings-nav{position:static}
  .popup-view{scroll-padding-top:6px}
  .popup-header{padding-block:5px}
  .preferences *{scroll-margin-top:4px}
}
@media(prefers-reduced-motion:reduce){
  button:active:not(:disabled),button:hover:not(:disabled),.popup-tabs button svg,.popup-tabs button[aria-selected=true] svg,.popup-tabs button:hover:not(:disabled) svg,.appearance-preview:hover .preview-orb,.orb:hover,.orb:active,.pill-shell:hover,.pill-shell:active,:host([data-dragging=yes]) .orb,:host([data-dragging=yes]) .pill-shell,.reset-credit:hover,.reset-credit:active,.usage-button:hover svg,.reset-credit:hover>svg,.open-link:hover svg,.done-button:hover:not(:disabled) svg,input[type=range]::-webkit-slider-thumb{transform:none!important;transition:none!important}
  .orb:active,.pill-shell:active{outline:2px solid var(--ring-color)}
  #exportSettings:hover:not(:disabled) svg,#importSettings:hover:not(:disabled) svg,.color-swatch:hover,.color-swatch:active,.color-sample:hover,.color-sample:active,.additional summary:active,.reset-help>summary:active{transform:none!important}
  .refresh-button[data-busy=yes]{border-color:var(--fill)}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
@media(forced-colors:active){.orb,.pill-shell,.orb-tooltip,.quota,.number-control,.color-control .hex,.action-button{border:1px solid CanvasText}.segments button[aria-checked=true],.popup-tabs button[aria-selected=true],.settings-nav button[aria-selected=true],.color-swatch[aria-expanded=true]{outline:2px solid Highlight;outline-offset:-2px}}
.profile-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 11px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.profile{min-width:0;display:flex;flex-direction:column;gap:6px;padding:9px 10px;border:1px solid var(--line-strong);border-radius:11px;background:var(--panel)}
.profile[data-active=yes]{border-color:var(--border-control)}
.profile-head,.profile-window{display:flex;align-items:baseline;gap:2px 6px;flex-wrap:wrap;justify-content:space-between}
.profile-head strong{font-size:14px;letter-spacing:-.01em}
.profile-head small,.profile-checked,.profile-window span,.profile-reset>span{font-size:12px;color:var(--muted)}
.profile[data-active=yes] .profile-head small{color:var(--text);font-weight:600}
.profile-windows{display:grid;min-width:0;gap:1px}
.profile-window b{font-size:14px;line-height:1.35;font-weight:600}
.profile-reset{padding-top:5px;border-top:1px solid var(--line);margin-top:auto}
.profile-reset .deadline{width:fit-content;font-weight:550;line-height:1.5;font-size:12px;max-width:100%;margin:1px 0}
.profile-reset[data-expiry=soon] .deadline{box-shadow:inset 0 0 0 1px var(--border-control);border-radius:5px;padding:2px 5px}
.profile-reset [data-clock]{min-width:0}
.profile-checked{margin-top:auto}
.profile-reset+.profile-checked{margin-top:0}
.reset-advice{margin:6px 0 4px;line-height:1.4;font-size:13px;font-weight:500;overflow-wrap:anywhere}
.orb-tooltip .reset-advice{font-size:max(12px,.9em)}
.burn-rate{display:block;color:var(--muted);font-weight:400;font-variant-numeric:tabular-nums}
.tip-pace .burn-rate{color:inherit;display:inline}
.tip-pace .burn-rate:before{content:" · "}
.profile-options{border-top:1px solid var(--line);padding-top:8px;margin-top:8px}
.profile-options .note{margin:3px 0}
[role=timer]{font-variant-numeric:tabular-nums;min-width:0}
.speed-chip{font-size:12px}
#overview{scroll-padding-top:6px}
@media(max-width:339px){
  .profile-grid{gap:6px}
  .profile{padding:8px}
  .profile-reset .deadline{font-size:12px;gap:3px}
}
@media(max-width:279px){
  .profile-grid,.quota-grid{grid-template-columns:minmax(0,1fr)}
}
@media(forced-colors:active){
  .profile[data-active=yes],.profile-reset[data-expiry=urgent] .deadline{outline:2px solid Highlight}
}

/* Quota, account and urgency are the only dashboard accents. */
:root,:host{${accentCSS(LIGHT_ACCENTS)}}
:root[data-theme=dark],:host([data-theme=dark]){${accentCSS(DARK_ACCENTS)}}
@media(prefers-color-scheme:dark){:root[data-theme=system],:host([data-theme=system]){${accentCSS(DARK_ACCENTS)}}}
.quota[data-tone],.quota[data-tone]:hover{border-color:var(--line);background:var(--panel)}
.quota[data-adaptive=true] .fill,.profile-window[data-tone=normal] b{--signal:var(--accent-healthy)}
.quota[data-tone=warning] .fill,.profile-window[data-tone=warning] b{--signal:var(--accent-caution)}
.quota[data-tone=danger] .fill,.profile-window[data-tone=critical] b{--signal:var(--accent-critical)}
.quota .fill{background:var(--signal,var(--fill))}
.quota[data-adaptive=false] .fill{background:var(--fill)}
.profile-window b{color:var(--signal,inherit)}
:is(.pace-line,.tip-pace)[data-pace=ahead]{color:var(--accent-healthy)}
:is(.pace-line,.tip-pace)[data-pace=fast]{color:var(--accent-caution)}
:is(.pace-line,.tip-pace)[data-pace=depleted]{color:var(--accent-critical)}
:is([data-tone=critical],[data-tone=danger]) .alert-mark{background:var(--accent-critical);color:var(--bg)}
[data-tone=warning] .alert-mark{color:var(--accent-caution);border-color:currentColor}
[data-profile=work]{--identity:var(--accent-work)}
[data-profile=personal]{--identity:var(--accent-personal)}
.plan[data-profile],.profile[data-profile] .profile-head strong{color:var(--identity,var(--text))}
.plan[data-profile]{text-transform:capitalize;font-weight:600}
.profile-grid{margin-bottom:8px;align-items:stretch}
.profile{gap:4px;padding-block:8px}
.profile-head small,.profile-checked{font-size:11px}
.profile-reset{padding-top:4px}
.profile-reset .deadline,.reset-expiry .deadline{width:fit-content;max-width:100%;border-radius:5px;line-height:1.45;overflow-wrap:anywhere;flex-wrap:wrap}
[data-expiry=normal] .deadline{color:var(--accent-healthy)}
[data-expiry=soon] .deadline,[data-expiry=urgent] .deadline,[data-expiry=expired] .deadline{--deadline:var(--accent-caution);padding:2px 6px}
[data-expiry=urgent] .deadline,[data-expiry=expired] .deadline{--deadline:var(--accent-critical)}
:is(.profile-reset,li):is([data-expiry=soon],[data-expiry=urgent],[data-expiry=expired]) .deadline,
.tip-credit .reset-expiry[data-tone] .deadline{background:color-mix(in srgb,var(--deadline,var(--accent-healthy)) 11%,transparent);color:var(--deadline,var(--accent-healthy));box-shadow:none}
.tip-credit .reset-expiry[data-tone=unknown] .deadline{color:inherit;background:none}
.tip-credit .reset-expiry[data-tone] .use-by{color:inherit}
.reset-advice{font-size:12px;color:var(--muted);font-weight:400}
.redeem-time,.profile-reset .redeem-time{display:block;color:var(--accent-caution);font-weight:600;font-size:12px;margin:3px 0;line-height:1.35}
.redeem-time[data-due=true],.profile-reset .redeem-time[data-due=true]{color:var(--accent-critical)}
.quota-grid>.quota,.quota-grid>.quota+.quota{padding:8px 10px}
.quota-grid>.quota .quota-value{margin-top:3px}
.quota-grid>.quota .reset-date{font-size:11px;line-height:1.3}
.pace-line{font-size:12px;line-height:1.4;overflow-wrap:anywhere}
.pace-line .burn-rate{font-size:11px}
.model-row{gap:4px 6px}
.model-row strong{margin-right:auto;overflow-wrap:anywhere}
.effort-chip,.speed-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:12px;line-height:1.4;font-weight:600;border:0;border-radius:6px;padding:3px 6px;max-width:100%;overflow-wrap:anywhere;background:var(--soft);color:var(--text)}
.speed-chip[data-speed=fast]{color:var(--accent-boost);background:color-mix(in srgb,var(--accent-boost) 12%,var(--panel))}
.effort-chip[data-effort=ultra]{color:var(--accent-ultra);background:color-mix(in srgb,var(--accent-ultra) 13%,var(--panel))}
.tier-dots{display:flex;gap:2px;flex-shrink:0}
.tier-dots i{width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.24}
.tier-dots i.on{opacity:1}
.tier-forecast{margin:2px 0 0;font-size:12px;overflow-wrap:anywhere}
.tier-heading{font-weight:550;color:var(--muted)}
.tier-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0}
.tier-estimate{border-radius:7px;line-height:1.4;padding:4px 6px;background:var(--panel);border:1px solid var(--line);font-size:11px;min-width:0;font-variant-numeric:tabular-nums}
.tier-estimate[aria-current=true]{border-color:var(--border-control);color:var(--text);background:var(--soft)}
.tier-estimate>span{display:block;font-weight:600}
.tier-estimate b{display:block;font-size:13px;font-weight:600}
.tier-estimate small,.tier-note,.pool-note{display:block;color:var(--muted);font-size:11px;line-height:1.4}
.tier-estimate[data-tone=healthy] b{color:var(--accent-healthy)}
.tier-estimate[data-tone=caution] b{color:var(--accent-caution)}
.tier-estimate[data-tone=critical] b{color:var(--accent-critical)}
.orb-tooltip{container-type:inline-size}
@container(max-width:235px){.tier-list{grid-template-columns:1fr}.tier-estimate{display:flex;align-items:baseline;gap:3px 6px;flex-wrap:wrap}.tier-estimate b{margin-left:auto}}
.orb-tooltip .tier-forecast,.orb-tooltip .pool-note,.orb-tooltip .reset-advice{color:inherit}
.orb-tooltip .tier-forecast{font-size:max(12px,.9em)}
.orb-tooltip .tier-estimate{font-size:max(11px,.85em);color:var(--text)}
.orb-tooltip .tier-note,.orb-tooltip .tier-heading{color:inherit}
.tip-window[data-tone] .tip-line strong{color:inherit}
.tip-window[data-tone] .tip-chip,.preview-slot[data-tone] .preview-tag{color:var(--tag-text);background:var(--tag-bg);border-color:var(--tag-border)}
.orb-tooltip .tip-window[data-tone] .tip-chip{color:var(--tag-text);background:var(--tag-bg);border-color:var(--tag-border)}
.appearance-preview .preview-orb[data-tone]{box-shadow:0 2px 6px rgba(0,0,0,.2)}
.appearance-preview .preview-slot[data-tone] .preview-tag{color:var(--tag-text);border-color:var(--tag-border)}
:host([data-layout]) .orb[data-tone],:host([data-layout]) .pill-shell[data-tone]{box-shadow:inset 0 0 0 1px var(--rim)}
:host([data-layout]) .orb[data-tone][data-shadow=yes],:host([data-layout]) .pill-shell[data-tone][data-shadow=yes]{box-shadow:inset 0 0 0 1px var(--rim),0 6px 18px rgba(0,0,0,.32)}
:host([data-layout]) .orb[data-zero=yes],:host([data-layout]) .pill-shell[data-zero=yes]{animation:none}
.hud-context{margin:5px auto 0;display:flex;align-items:center;justify-content:center;gap:3px;flex-wrap:wrap;max-width:calc(var(--viewport-w,100vw) - 24px);pointer-events:none}
.hud-context .effort-chip,.hud-context .speed-chip{font-size:11px;padding:2px 5px;gap:3px;line-height:1.4;border-radius:7px;box-shadow:0 1px 5px rgba(0,0,0,.22)}
.hud-context .tier-dots i{width:3px;height:3px}
:host([data-layout=column]) .hud-context{max-width:75px}
:host([data-layout=column]) .hud-context .tier-dots{gap:1px}
:host([data-layout]) .pill-cluster{justify-content:center}
:host([data-layout=column]) .pill-cluster{align-items:center}
:host([data-context=yes]){--hud-reserve:28px}
:host([data-layout=column][data-context=yes]){--hud-reserve:52px}
@media(max-height:150px){.hud-context .tier-dots{display:none}.hud-context{margin-top:1px}}
@media(forced-colors:active){
  .tier-estimate[aria-current=true],.speed-chip,.effort-chip{outline:1px solid Highlight}
  .tier-dots i.on,.fill,.tip-bar-fill{forced-color-adjust:none;background:Highlight}
}

`;
function setRail(range,key,val,cfg){
  const spec=C.NUMERIC_SPECS[key];
  const upper=C.numericLimits(key,cfg)[1];
  const min=Math.min(spec.rail[0],val),max=Math.max(val,Math.min(spec.rail[1],upper));
  // Step mismatch otherwise silently snaps an exact 347 px to 350 px.
  const step=Number.isInteger((val-min)/spec.step)?spec.step:spec.integer?1:'any';
  if(range.min!==String(min))range.min=String(min);
  if(range.max!==String(max))range.max=String(max);
  if(range.step!==String(step))range.step=String(step);
  if(range.value!==String(val))range.value=String(val);
  const fraction=(val-min)/(max-min||1);
  range.style?.setProperty('--level',Math.max(0,Math.min(100,fraction*100))+'%');
}
function syncSliderControl(root,getEl,key,val,railMin,railMax,rangeId,numId,resetId,defaultVal,extId,cfg){
  const byId=getEl||(id=>root.getElementById(id));
  const range=byId(rangeId),num=byId(numId),resetBtn=byId(resetId),ext=byId(extId);
  const str=String(val),extended=val<railMin||val>railMax;
  const spec=C.NUMERIC_SPECS[key],unit=unitLabel(key,spec),name=key==='diameter'?t.circleSize:t[key];
  if(range){
    setRail(range,key,val,cfg);
    range.title=sliderHint(defaultVal,unit)+' · Delete';
    range.setAttribute?.('aria-keyshortcuts','Delete');
    range.setAttribute?.('aria-valuetext',val+' '+unit);
  }
  if(resetBtn){
    resetBtn.title=resetTitle(name,defaultVal,unit);
    resetBtn.setAttribute?.('aria-label',resetBtn.title);
  }
  if(num&&root.activeElement!==num){if(num.value!==str)num.value=str;num.setAttribute?.('aria-invalid','false');}
  if(ext)ext.hidden=!extended;
  if(resetBtn){const atDef=val===defaultVal;resetBtn.disabled=atDef;resetBtn.setAttribute?.('aria-disabled',String(atDef));}
}
function setControls(root,cfg,getEl){
  const byId=getEl||(id=>root.getElementById(id));
  const maxRing=Math.floor(cfg.diameter/4)/2;
  for(const key of Object.keys(numericControls)){
    const spec=numericControls[key];
    const val=displayNumber(key,cfg);
    const railMax=key==='ringWidth'?Math.min(spec.max,maxRing):key==='criticalAt'?Math.min(spec.max,cfg.warningAt):spec.max;
    const defVal=key==='ringWidth'?Math.min(spec.default,maxRing):key==='criticalAt'?C.effectiveDefault('criticalAt',cfg):spec.default;
    syncSliderControl(root,byId,key,val,spec.min,railMax,key+'Range',key,'reset_'+key,defVal,key+'Range_ext',cfg);
    if(key==='warningAt'||key==='criticalAt')byId(key+'Range')?.setAttribute?.('aria-valuetext',val===0?t.thresholdOff:val+'%');
  }
  const dRail=C.NUMERIC_SPECS.diameter.rail;
  syncSliderControl(root,byId,'diameter',cfg.diameter,dRail[0],dRail[1],'diameterPrefRange','diameterPrefNumber','reset_diameterPref',50,'diameterPrefRange_ext',cfg);
  syncSliderControl(root,byId,'diameter',cfg.diameter,dRail[0],dRail[1],'diameter','diameterNumber','reset_diameter',50,'diameter_ext',cfg);
  const dMin=byId('diameterMin'),dMax=byId('diameterMax');
  if(dMin)dMin.textContent=String(Math.min(dRail[0],cfg.diameter));
  if(dMax)dMax.textContent=String(Math.max(dRail[1],cfg.diameter))+' px';
  for(const [key,values] of Object.entries(radioGroups)){
    const active=String(cfg[key]);
    for(const val of values){
      const node=byId(`${key}_${val}`),checked=String(val)===active;
      if(node){
        node.setAttribute?.('aria-checked',String(checked));
        node.setAttribute?.('tabindex',checked?'0':'-1');
      }
    }
  }
  for(const key of toggles){const node=byId(key);if(node&&node.checked!==cfg[key])node.checked=cfg[key];}
  const colors=effectiveColors(cfg),painted=paintColors(cfg),overrideCount=Object.keys(cfg.colorOverrides||{}).length;
  for(const key of C.COLOR_KEYS){
    const picker=byId('color_'+key),hex=byId('hex_'+key),resetBtn=byId('resetColor_'+key),lbl=byId('colorLabel_'+key);
    if(lbl&&(key==='warning'||key==='critical')){
      const text=colorLabel(key,cfg);
      lbl.textContent=text;
      picker?.setAttribute?.('aria-label',t.editColor+' · '+text);
      hex?.setAttribute?.('aria-label',text+' HEX / RGB');
      resetBtn?.setAttribute?.('aria-label',t.resetParam+' · '+text);
    }
    if(picker&&picker.style.getPropertyValue?.('--swatch')!==painted[key]){
      picker.style.setProperty('--swatch',painted[key]);
      picker.title=t.preview+' · '+painted[key].toUpperCase();
    }
    if(hex&&root.activeElement!==hex){if(hex.value!==colors[key])hex.value=colors[key];hex.setAttribute?.('aria-invalid','false');}
    if(resetBtn){const has=!!cfg.colorOverrides?.[key];resetBtn.disabled=!has;resetBtn.setAttribute?.('aria-disabled',String(!has));}
  }
  const presetDark=byId('presetDark'),presetLight=byId('presetLight'),customBadge=byId('colorCustomBadge'),resetColors=byId('resetColors');
  if(presetDark)presetDark.setAttribute?.('aria-pressed',String(cfg.theme==='dark'&&overrideCount===0));
  if(presetLight)presetLight.setAttribute?.('aria-pressed',String(cfg.theme==='light'&&overrideCount===0));
  if(customBadge)customBadge.hidden=overrideCount===0;
  if(resetColors)resetColors.disabled=overrideCount===0;
  for(const mode of ['Panel','Compact','Icon']){
    const node=byId('mode'+mode),checked=String(mode==='Icon'?cfg.hidden:mode==='Compact'?!cfg.hidden&&cfg.collapsed:!cfg.hidden&&!cfg.collapsed);
    if(node){
      if(node.getAttribute?.('aria-checked')!==checked)node.setAttribute('aria-checked',checked);
      node.setAttribute?.('tabindex',checked==='true'?'0':'-1');
    }
  }
}
globalThis.LimitLiveUI={effortBadges,tierRows,tierHTML,redemptionWindow,projected,adviceText,tickClocks,profilesHTML,liveClock,settingsSections,previewHTML,orbModel,secondaryOrbModel,miniMetrics,ringToneColor,shortTag,sizeControl,colorSamples,colorLabel,poolHTML,modelLabel,formatStatusSummary,effectiveColors,paintColors,animateValue,setRail,displayNumber,resetsHTML,tooltipHTML,numericControls,toggles,radioGroups,t,get ru(){return ru},get language(){return language},setLanguage,usageURL,esc,svg,percent,label,countdown,dateTime,shortTime,meters,controls,styles,setControls};
})();
