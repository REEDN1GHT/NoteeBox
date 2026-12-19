/* Local, editable whiteboard starters. Preview and insertion share the same primitives. */
(() => {
  "use strict";
  const l = (en,ru)=>({en,ru});
  const catalog = [
    {id:"retro",category:"team",title:l("Retrospective","Ретроспектива"),desc:l("Review what worked, what got in the way, and what to change.","Обсудите, что сработало, что мешало и что изменить."),make:retro},
    {id:"story-map",category:"product",title:l("User Story Map","Карта пользовательских историй"),desc:l("Map activities and steps across two release lanes.","Разложите шаги и истории по активностям и двум релизам."),make:stories},
    {id:"customer-journey",category:"product",title:l("Customer Journey Map","Карта клиентского пути"),desc:l("Compare actions, touchpoints, needs, pain points, emotions and opportunities across a journey.","Сопоставьте действия, точки контакта, потребности, проблемы, эмоции и улучшения по этапам пути."),make:journey},
    {id:"raci",category:"team",title:l("RACI matrix","Матрица RACI"),desc:l("Assign who owns, performs, advises on, and sees each task.","Распределите ответственность, исполнение, консультации и информирование."),make:raci},
    {id:"process",category:"team",title:l("Decision process","Процесс с развилкой"),desc:l("Start with a decision, two branches, and a shared outcome.","Возьмите за основу решение, две ветки и общий результат."),make:process},
    {id:"swot",category:"product",title:l("SWOT analysis","SWOT-анализ"),desc:l("Compare strengths, weaknesses, opportunities, and threats.","Сопоставьте сильные и слабые стороны, возможности и угрозы."),make:swot},
    {id:"desktop",category:"design",title:l("Desktop wireframe","Каркас для компьютера"),desc:l("Editable header, sidebar, filters, cards and table.","Редактируемые шапка, меню, фильтры, карточки и таблица."),make:desktop},
    {id:"tablet",category:"design",title:l("Tablet wireframe","Каркас для планшета"),desc:l("Editable navigation and a two-column dashboard.","Редактируемые навигация и экран с двумя колонками."),make:tablet},
    {id:"mobile",category:"design",title:l("Mobile wireframe","Каркас для телефона"),desc:l("Editable search, list, buttons, and tab bar. No clickable prototype.","Редактируемые поиск, список, кнопки и вкладки. Без кликабельных переходов."),make:mobile},
    {id:"test-coverage",category:"team",title:l("Test coverage map","Карта тестового покрытия"),desc:l("Compare positive, negative, and boundary scenarios by feature.","Сопоставьте позитивные, негативные и граничные сценарии по функциям."),make:coverage}
  ];

  function laneSeed(t,title,lanes,columns=3){
    const swatches=["blue","mint","lavender","rose","yellow"],cards=[],frames=[];
    for(const [i,[name,...notes]] of lanes.entries()){
      const x=i%columns*240,y=Math.floor(i/columns)*344,w=221,h=notes.length>1?316:182;
      frames.push(frame("lane"+i,t(name),x,y,w,h));
      notes.forEach((value,j)=>cards.push(n("note"+i+"_"+j,t(value),x+14,y+49+j*126,192,103,swatches[i%swatches.length])));
    }
    return result(frames,cards);
  }
  function treeSeed(t,title,root,leaves,{vertical=false}={}){
    const width=780,height=480,cards=[n("root",t(root),vertical?294:54,vertical?60:194,192,88,"blue","rounded")],connections=[];
    for(const [i,[name,tag]] of leaves.entries()){
      const x=vertical?34+i*246:510,y=vertical?329:52+i*115;
      cards.push(n("leaf"+i,t(name),x,y,210,85,["mint","rose","lavender","yellow"][i],"rounded"));
      connections.push(edge("root","leaf"+i,tag?t(tag):""));
    }
    return result([frame("diagram",t(title),0,0,width,height)],cards,connections);
  }
  const starter=(id,category,en,ru,enDesc,ruDesc,make)=>({id,category,title:l(en,ru),desc:l(enDesc,ruDesc),make});
  catalog.push(
    starter("brainstorm","team","Brainstorming","Мозговой штурм","Collect ideas, cluster themes and choose what to try.","Соберите идеи, найдите общие темы и выберите эксперимент.",
      t=>laneSeed(t,l("Ideas","Идеи"),[[l("Collect","Собрать"),l("Unfiltered idea","Идея без оценки"),l("Another possibility","Ещё один вариант")],[l("Cluster","Сгруппировать"),l("Shared theme","Общая тема"),l("Open question","Открытый вопрос")],[l("Choose","Выбрать"),l("Testable idea","Проверяемая идея"),l("How to validate","Как проверить")]])),
    starter("mindmap-starter","team","Mind Map starter","Интеллект-карта: заготовка","A canvas topic and editable branches; not a separate Mind Map workspace.","Тема и редактируемые ветви на холсте; не отдельное представление Mind Map.",
      t=>treeSeed(t,l("Map","Карта"),l("Central topic","Главная тема"),[[l("Context","Контекст")],[l("Ideas","Идеи")],[l("Next steps","Следующие шаги")]])),
    starter("scrum","team","Scrum planning canvas","Планирование Scrum","Frame the sprint goal, backlog and review. For live task statuses, use the Kanban workspace.","Выделите цель спринта, бэклог и обзор. Статусы задач ведите в разделе «Канбан».",
      t=>laneSeed(t,l("Scrum","Scrum"),[[l("Sprint goal","Цель спринта"),l("User outcome","Результат для пользователя"),l("Definition of done","Критерии готовности")],[l("Backlog","Бэклог спринта"),l("Committed story","Запланированный сценарий"),l("Capacity","Ёмкость команды")],[l("Review","Обзор"),l("Demo outcome","Что показать"),l("Questions","Вопросы")]])),
    starter("sprint","team","Sprint Planning","Планирование спринта","Estimate work, check capacity and choose a scope.","Оцените работу, сверьтесь с ёмкостью и выберите объём.",
      t=>laneSeed(t,l("Sprint","Спринт"),[[l("Priorities","Приоритеты"),l("Sprint objective","Цель"),l("Highest-value story","Самый ценный сценарий")],[l("Capacity","Доступность"),l("Team availability","Доступность команды"),l("Dependencies","Зависимости")],[l("Commitment","Объём работ"),l("In scope","Берём"),l("Explicitly out of scope","Не берём")]])),
    starter("pest","product","PEST analysis","PEST-анализ","Record political, economic, social and technological drivers.","Запишите политические, экономические, социальные и технологические факторы.",
      t=>laneSeed(t,l("PEST","PEST"),[[l("Political","Политические"),l("Rules and policy","Политика и правила")],[l("Economic","Экономические"),l("Costs and demand","Затраты и спрос")],[l("Social","Социальные"),l("Audience behavior","Поведение аудитории")],[l("Technological","Технологические"),l("Infrastructure and change","Инфраструктура и изменения")]],2)),
    starter("roadmap","product","Now / Next / Later roadmap","Роадмап «Сейчас / Далее / Потом»","Sequence outcomes without fixing calendar dates.","Разложите результаты по очередности без жёстких дат.",
      t=>laneSeed(t,l("Roadmap","Роадмап"),[[l("Now","Сейчас"),l("Current outcome","Текущий результат"),l("Evidence","Как проверить")],[l("Next","Далее"),l("Next outcome","Следующий результат"),l("Dependency","Зависимость")],[l("Later","Потом"),l("Opportunity","Возможность"),l("Trigger to revisit","Когда вернуться")]])),
    starter("eisenhower","product","Eisenhower matrix","Матрица Эйзенхауэра","Triage urgent and important work into four action boxes.","Распределите дела по срочности и важности.",
      t=>laneSeed(t,l("Eisenhower","Эйзенхауэр"),[[l("Do now","Сделать сейчас"),l("Urgent and important","Срочно и важно")],[l("Schedule","Запланировать"),l("Important, not urgent","Важно, не срочно")],[l("Delegate","Делегировать"),l("Urgent, not important","Срочно, не важно")],[l("Drop","Исключить"),l("Neither","Не срочно и не важно")]],2)),
    starter("impact-effort","product","Impact / Effort","Влияние / Усилия","Compare quick wins, bigger bets, fillers and low priorities.","Отделите быстрые победы от затратных идей с низкой отдачей.",
      t=>laneSeed(t,l("Impact / Effort","Влияние / Усилия"),[[l("Quick win","Быстрая победа"),l("High impact · low effort","Высокое влияние · мало усилий")],[l("Big bet","Крупная ставка"),l("High impact · high effort","Высокое влияние · много усилий")],[l("Filler","В свободное время"),l("Low impact · low effort","Малое влияние · мало усилий")],[l("Avoid","Избегать"),l("Low impact · high effort","Малое влияние · много усилий")]],2)),
    starter("bmc","product","Business Model Canvas","Канва бизнес-модели","Editable prompts for all nine business-model blocks.","Редактируемые подсказки для всех девяти блоков бизнес-модели.",
      t=>matrix(t,l("Business model","Бизнес-модель"),[l("Value","Ценность"),l("Delivery","Доставка ценности"),l("Economics","Экономика")],
        [[l("Value propositions","Ценностное предложение"),l("Customer relationships","Отношения с клиентами"),l("Customer segments","Сегменты клиентов")],
         [l("Key partners","Ключевые партнёры"),l("Key activities","Ключевые виды деятельности"),l("Key resources","Ключевые ресурсы")],
         [l("Channels","Каналы"),l("Cost structure","Структура затрат"),l("Revenue streams","Источники доходов")]],
        [l("Customers","Клиенты"),l("Operations","Операции"),l("Viability","Жизнеспособность")],[])),
    starter("architecture","design","Architecture diagram","Диаграмма архитектуры","Editable client, service, storage and event flow.","Редактируемая схема клиента, сервиса, хранения и событий.",
      t=>treeSeed(t,l("System context","Контекст системы"),l("Application service","Сервис приложения"),[
        [l("Client","Клиент"),l("Request / response","Запрос / ответ")],[l("Storage","Хранилище"),l("Read / write","Чтение / запись")],[l("Background worker","Фоновая обработка"),l("Event","Событие")]])),
    starter("org-structure","team","Org Chart starter","Оргструктура: заготовка","One lead with three editable reporting lines.","Руководитель и три редактируемые линии подчинения.",
      t=>treeSeed(t,l("Organization","Организация"),l("Team lead","Руководитель"),[[l("Product","Продукт")],[l("Engineering","Разработка")],[l("Operations","Операции")]],{vertical:true})),
    starter("test-plan","team","Test Plan","План тестирования","Specify scope, environments, coverage, risks, exit and deliverables.","Укажите объём, окружения, покрытие, риски, условия выхода и артефакты.",
      t=>laneSeed(t,l("Plan","План"),[[l("Scope","Объём"),l("Features and exclusions","Функции и исключения"),l("Environments and data","Окружения и данные")],[l("Execution","Выполнение"),l("Risk-oriented coverage","Покрытие по рискам"),l("Runs and owners","Прогоны и ответственные")],[l("Sign-off","Завершение"),l("Exit criteria","Критерии выхода"),l("Evidence and report","Артефакты и отчёт")]])),
    starter("test-strategy","team","Test Strategy","Стратегия тестирования","Set principles, automation boundaries, and quality indicators.","Определите принципы, границы автоматизации и показатели качества.",
      t=>laneSeed(t,l("Strategy","Стратегия"),[[l("Approach","Подход"),l("Risk model","Модель рисков"),l("Test levels","Уровни проверок")],[l("Automation","Автоматизация"),l("Stable assertions","Стабильные проверки"),l("Manual exploration","Ручное исследование")],[l("Signals","Сигналы"),l("Quality indicators","Показатели качества"),l("Release gate","Критерии релиза")]])),
    starter("root-cause","team","Root Cause Analysis","Анализ первопричины","Capture facts, verify a cause, and name prevention actions.","Зафиксируйте факты, подтвердите причину и определите профилактику.",
      t=>laneSeed(t,l("RCA","RCA"),[[l("Facts","Факты"),l("What happened?","Что произошло?"),l("Evidence and timeline","Доказательства и хронология")],[l("Cause","Причина"),l("Most likely explanation","Наиболее вероятное объяснение"),l("How to verify?","Как подтвердить?")],[l("Prevention","Профилактика"),l("Corrective action","Исправление"),l("Owner and deadline","Ответственный и срок")]])),
    starter("fishbone","team","Fishbone diagram","Диаграмма Исикавы","Branch editable cause groups toward an effect.","Разложите возможные причины по ветвям и свяжите с последствием.",
      t=>{
        const labels=[l("People","Люди"),l("Methods","Методы"),l("Tools","Инструменты"),l("Materials","Материалы"),l("Measurement","Измерение"),l("Environment","Среда")],
          cards=[n("effect",t(l("Observed effect","Наблюдаемый эффект")),807,224,210,112,"rose","rectangle")],connections=[];
        for(let i=0;i<3;i++){
          const x=78+i*245,hub="hub"+i;
          cards.push(n(hub,t(l("Cause","Причина")),x+42,236,132,88,"paper","rounded"),
            n("above"+i,t(labels[i]),x,50,175,96,"blue"),n("below"+i,t(labels[i+3]),x,420,175,96,"mint"));
          connections.push(edge("above"+i,hub),edge("below"+i,hub),edge(hub,i===2?"effect":"hub"+(i+1)));
        }
        return result([frame("fish",t(l("Cause and effect","Причина и следствие")),0,0,1050,548)],cards,connections);
      }),
    starter("five-whys","team","5 Whys","5 почему","Follow an evidence chain from symptom to a testable cause.","Идите от симптома к проверяемой причине по цепочке вопросов.",
      t=>{
        const cards=[n("problem",t(l("State the problem","Опишите проблему")),20,55,175,98,"rose")],connections=[];
        for(let i=1;i<=5;i++){cards.push(n("why"+i,t(l("Why?","Почему?"))+" "+i,20+i*192,55,175,98,"blue","rounded"));connections.push(edge(i===1?"problem":"why"+(i-1),"why"+i));}
        return result([frame("whys",t(l("From symptom to cause","От симптома к причине")),0,0,1180,180)],cards,connections);
      }),
    starter("decision-tree","team","Decision Tree","Дерево решений","An editable question with labeled conditions and outcomes.","Редактируемый вопрос с подписанными условиями и исходами.",
      t=>treeSeed(t,l("Options","Варианты"),l("Which path fits?","Какой путь подходит?"),[[l("Accept","Принять"),l("Meets rules","Подходит")],[l("Request evidence","Запросить данные"),l("Unknown","Неясно")],[l("Reject","Отклонить"),l("Does not fit","Не подходит")]])),
    starter("erd-starter","design","ERD starter","ERD: заготовка","Editable entities with PK/FK fields and labeled cardinality.","Редактируемые сущности с PK/FK и подписями кратности.",
      t=>result([frame("erd",t(l("Entity relationships","Связи сущностей")),0,0,715,260)],[
        n("account","Account\nPK id\nemail",20,53,196,156,"blue","rectangle"),n("note","Note\nPK id\nFK account_id\ntitle",455,53,220,156,"mint","rectangle")
      ],[edge("account","note","1 : N")])),
    starter("uml-starter","design","UML class diagram starter","UML: диаграмма классов","Two editable classes, properties, operations and association.","Два редактируемых класса, свойства, операции и связь.",
      t=>result([frame("uml",t(l("Classes","Классы")),0,0,675,265)],[
        n("repo","NoteRepository\n+ find(id): Note\n+ save(note): void",26,52,244,164,"blue","rectangle"),
        n("note","Note\n− id: UUID\n− text: String\n+ edit(value): void",410,52,235,164,"lavender","rectangle")
      ],[edge("repo","note",t(l("stores","хранит")))]))
  );
  const languages = {
    en:{title:"Board templates",search:"Search templates",filter:"Category",categories:{all:"All templates",favorite:"Favorites",team:"Teamwork",product:"Product",design:"Wireframes"},close:"Close",insert:"Insert into board",fav:"Favorite",preview:"Template preview",empty:"No templates found",objects:"editable objects",failed:"The template did not fit. Check the board’s object and frame limits."},
    ru:{title:"Шаблоны доски",search:"Поиск по шаблонам",filter:"Категория",categories:{all:"Все шаблоны",favorite:"Избранное",team:"Команда",product:"Продукт",design:"Каркасы"},close:"Закрыть",insert:"Вставить на доску",fav:"Избранное",preview:"Предпросмотр шаблона",empty:"Шаблоны не найдены",objects:"редактируемых объектов",failed:"Шаблон не вставился. Проверьте лимиты объектов и фреймов на доске."}
  };
  const n=(id,text,x,y,width=190,height=106,color="paper",shape="sticky")=>({id,text,x,y,width,height,color,shape});
  const heading=(id,text,x,y,width=182)=>n(id,text,x,y,width,58,"paper","text");
  const frame=(id,title,x,y,width,height)=>({id,title,x,y,width,height});
  const edge=(from,to,label="")=>({from,to,directed:true,elbow:false,label});
  const result=(frames,cards,connections=[],groups=[])=>({frames,cards,connections,groups});
  function retro(t){
    const labels=[l("What worked","Что получилось"),l("What got in the way","Что мешало"),l("What to try next","Что попробовать")];
    const notes=[[l("A win worth keeping","Что стоит сохранить"),l("Thank someone","Кого поблагодарить")],[l("A blocker to remove","Какой барьер убрать"),l("A lesson to share","Какой вывод сделать")],[l("One improvement","Одно улучшение"),l("Owner and next step","Ответственный и следующий шаг")]];
    const frames=[],cards=[];
    for(const [i,label] of labels.entries()){
      const x=i*244;frames.push(frame("lane"+i,t(label),x,0,222,336));
      for(const [j,text] of notes[i].entries())cards.push(n("note"+i+j,t(text),x+18,57+j*128,186,112,["mint","rose","blue"][i]));
    }
    return result(frames,cards);
  }
  function stories(t){
    const flow=[l("Get started","Начало работы"),l("Create first note","Первая заметка"),l("Find it again","Повторный поиск")];
    const step=[l("Sign in","Войти"),l("Add a note","Создать заметку"),l("Open recent notes","Открыть недавние")];
    const mandatory=[l("As a user, I can sign in","Как пользователь, я могу войти"),l("I can write and save a note","Я могу написать и сохранить"),l("I can find my last note","Я могу найти последнюю заметку")];
    const later=[l("Recover my account","Восстановить доступ"),l("Add tags to my note","Добавить теги"),l("Filter notes by tag","Отфильтровать по тегу")];
    const cards=[];
    const frames=[
      frame("activities",t(l("Activities and steps","Активности и шаги")),0,0,740,232),
      frame("mvp",t(l("Release 1 · MVP","Релиз 1 · MVP")),0,248,740,165),
      frame("later",t(l("Release 2 · Later","Релиз 2 · Затем")),0,429,740,165)
    ];
    for(let i=0;i<flow.length;i++){
      const x=20+i*239;
      cards.push(n("activity"+i,t(flow[i]),x,50,211,80,"blue","rounded"),n("step"+i,t(step[i]),x,137,211,80,"paper","rectangle"));
      cards.push(n("story"+i,t(mandatory[i]),x,298,211,97,"mint"),n("later"+i,t(later[i]),x,479,211,97,"lavender"));
    }
    return result(frames,cards);
  }
  function matrix(t,title,columns,data,labels,colors){
    const width=196,gap=11,start=166,cards=[];
    cards.push(heading("corner",t(l("Work item","Задача")),14,50,145));
    for(const [i,name] of columns.entries())cards.push(n("col"+i,t(name),start+i*(width+gap),50,width,80,"blue","rounded"));
    for(const [j,line] of data.entries()){
      cards.push(heading("row"+j,t(labels[j]),14,142+j*92,145));
      for(const [i,cell] of line.entries())
        cards.push(n("cell"+j+i,t(cell),start+i*(width+gap),142+j*92,width,81,colors[j]?.[i]??"paper","rectangle"));
    }
    return result([frame("matrix",t(title),0,0,start+columns.length*(width+gap)+5,148+data.length*92)],cards);
  }
  function raci(t){
    return matrix(t,l("Who does what?","Кто за что отвечает?"),
      [l("Product owner","Владелец продукта"),l("Delivery team","Команда"),l("Reviewer","Ревьюер"),l("Stakeholder","Стейкхолдер")],
      [[l("A · Accountable","A · Ответственный"),l("R · Responsible","R · Исполнитель"),l("C · Consulted","C · Консультирует"),l("I · Informed","I · В курсе")],
       [l("C · Consulted","C · Консультирует"),l("R · Responsible","R · Исполнитель"),l("A · Accountable","A · Ответственный"),l("I · Informed","I · В курсе")],
       [l("A · Accountable","A · Ответственный"),l("R · Responsible","R · Исполнитель"),l("C · Consulted","C · Консультирует"),l("I · Informed","I · В курсе")]],
      [l("Plan","План"),l("Review","Проверка"),l("Release","Релиз")],
      [["mint","blue","lavender","paper"],["lavender","blue","mint","paper"],["mint","blue","lavender","paper"]]);
  }
  function journey(t){
    return matrix(t,l("From discovery to first value","От знакомства до первого результата"),
      [l("Discover","Узнаёт"),l("Try","Пробует"),l("Return","Возвращается")],
      [[l("Read the introduction","Читает описание"),l("Create a first note","Создаёт первую заметку"),l("Reopen the workspace","Открывает пространство")],
      [l("Product page","Страница проекта"),l("Onboarding","Первый запуск"),l("Recent notes","Недавние заметки")],
      [l("Understand the value","Понять пользу"),l("Start without a tutorial","Начать без обучения"),l("Find previous work","Найти свои записи")],
      [l("Generic description","Мало конкретики"),l("Empty workspace","Пустой экран"),l("Unclear navigation","Неочевидная навигация")],
      [l("2 / 5 · Curious","2 / 5 · Интерес"),l("3 / 5 · Unsure","3 / 5 · Сомнение"),l("4 / 5 · Confident","4 / 5 · Уверенность")],
      [l("Show a real example","Показать пример"),l("Add a starter template","Предложить шаблон"),l("Highlight recent work","Выделить недавнее")]],
      [l("Action","Действие"),l("Touchpoint","Точка контакта"),l("Need","Потребность"),l("Pain point","Проблема"),l("Feeling · 1–5","Эмоция · 1–5"),l("Opportunity","Улучшение")],
      [[ "blue","blue","blue" ],[],[],["rose","rose","rose"],["rose","lavender","mint"],["mint","mint","mint"]]);
  }
  function coverage(t){
    return matrix(t,l("Coverage scenarios","Сценарии покрытия"),
      [l("Positive","Позитивный"),l("Negative","Негативный"),l("Boundary","Граничный")],
      [[l("Valid account","Валидные данные"),l("Invalid password","Неверный пароль"),l("Maximum attempts","Максимум попыток")],
      [l("Save edited text","Сохранить правки"),l("Reject stale edit","Отклонить устаревшие правки"),l("Maximum length","Максимальная длина")],
      [l("Known keyword","Знакомое слово"),l("No matches","Нет совпадений"),l("Empty query","Пустой запрос")]],
      [l("Sign in","Вход"),l("Edit note","Правка заметки"),l("Search","Поиск")],
      Array.from({length:3},()=>["mint","rose","lavender"]));
  }
  function swot(t){
    const entries=[[l("Strengths","Сильные стороны"),l("What do we do well?","Что у нас получается лучше всего?"),"mint"],
      [l("Weaknesses","Слабые стороны"),l("What slows us down?","Что нас тормозит?"),"rose"],
      [l("Opportunities","Возможности"),l("What could we use?","Чем можно воспользоваться?"),"blue"],
      [l("Threats","Угрозы"),l("What could go wrong?","Что может помешать?"),"lavender"]];
    return result(entries.map(([name],i)=>frame("quad"+i,t(name),i%2*254,Math.floor(i/2)*177,233,158)),
      entries.map(([,text,color],i)=>n("swot"+i,t(text),i%2*254+16,Math.floor(i/2)*177+42,200,94,color)));
  }
  function process(t){
    const cards=[
      n("start",t(l("Receive request","Получить запрос")),240,50,220,72,"blue","terminal"),
      n("decision",t(l("Everything provided?","Всё на месте?")),240,175,220,135,"lavender","diamond"),
      n("more",t(l("Ask for details","Уточнить детали")),26,371,225,93,"rose","rectangle"),
      n("go",t(l("Proceed","Продолжить")),450,371,225,93,"mint","rectangle"),
      n("end",t(l("Record outcome","Зафиксировать итог")),240,528,220,72,"blue","terminal")];
    return result([frame("process",t(l("Request workflow","Обработка запроса")),0,0,700,630)],cards,
      [edge("start","decision"),edge("decision","more",t(l("No","Нет"))),edge("decision","go",t(l("Yes","Да"))),edge("more","end"),edge("go","end")]);
  }
  function desktop(t){
    return result([frame("screen",t(l("Desktop · Dashboard","Компьютер · Панель")),0,0,1050,647)],[
      n("header",t(l("Application  /  Dashboard                               Account","Приложение  /  Панель                             Аккаунт")),20,53,1010,80,"blue","rectangle"),
      n("sidebar",t(l("Overview\n\nWorkspaces\n\nReports\n\nSettings","Обзор\n\nПространства\n\nОтчёты\n\nНастройки")),20,145,170,470,"paper","rectangle"),
      heading("title",t(l("Dashboard","Панель")),210,147,320),
      n("filter",t(l("Search records…","Поиск записей…")),210,220,438,80,"paper","rounded"),
      n("cta",t(l("New record","Новая запись")),838,220,191,80,"blue","rounded"),
      ...[l("Total records","Всего записей"),l("In progress","В работе"),l("Completed","Готово")].map((x,i)=>n("metric"+i,t(x),210+273*i,319,259,92,["paper","lavender","mint"][i],"rounded")),
      n("table",t(l("Record                             State                 Assigned to                 Updated\n\nItem A                              In progress         —                              Today\n\nItem B                              Complete            —                              Yesterday","Запись                         Статус                       Ответственный                 Обновлено\n\nЗапись A                       В работе                    —                                       Сегодня\n\nЗапись B                       Готово                       —                                       Вчера")),210,428,819,188,"paper","rectangle")
    ]);
  }
  function tablet(t){
    return result([frame("screen",t(l("Tablet · Overview","Планшет · Обзор")),0,0,742,561)],[
      n("header",t(l("Workspace          Overview          Reports","Пространство          Обзор          Отчёты")),18,49,706,80,"blue","rounded"),
      heading("title",t(l("Activity","Активность")),18,137,240),
      n("search",t(l("Search…","Поиск…")),18,210,450,80,"paper","rounded"),
      n("action",t(l("New item","Новая запись")),492,210,232,80,"mint","rounded"),
      n("list",t(l("Recent items\n\nItem A\n\nItem B\n\nItem C","Последние записи\n\nЗапись A\n\nЗапись B\n\nЗапись C")),18,311,388,220,"paper","rectangle"),
      n("panel",t(l("Details\n\nSelect an item","Детали\n\nВыберите запись")),423,311,301,220,"lavender","rounded")
    ]);
  }
  function mobile(t){
    return result([frame("screen",t(l("Mobile · Inbox","Телефон · Входящие")),0,0,368,744)],[
      n("header",t(l("Inbox                                    Profile","Входящие                            Профиль")),12,47,344,80,"blue","rounded"),
      n("search",t(l("Search messages…","Поиск сообщений…")),12,139,344,80,"paper","rounded"),
      heading("section",t(l("Recent","Недавние")),12,228,150),
      ...[l("Draft note\nToday","Черновик\nСегодня"),l("Team update\nYesterday","Новости команды\nВчера"),l("Checklist\nMonday","Чек-лист\nПонедельник")].map((x,i)=>n("item"+i,t(x),12,289+i*86,344,80,"paper","rectangle")),
      n("action",t(l("New message","Новое сообщение")),192,556,164,80,"blue","rounded"),
      n("tabs",t(l("Inbox      Drafts      Settings","Входящие      Черновики      Настройки")),12,649,344,80,"lavender","rounded")
    ]);
  }
  const normalized=lang=>String(lang).toLowerCase().split("-")[0]==="ru"?"ru":"en";
  function create(id,language="en"){
    const entry=catalog.find(c=>c.id===id);if(!entry)return null;
    const lang=normalized(language),t=p=>p[lang];
    return {...entry.make(t),title:t(entry.title)};
  }
  const make=(tag,cls="",text="")=>{const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;};
  const svg=(tag,attrs,text)=>{const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [k,v] of Object.entries(attrs??{}))el.setAttribute(k,String(v));if(text)el.textContent=text;return el;};
  const short=(str,max)=>str.length<=max?str:str.slice(0,max-1)+"…";
  const iconArrow = (x,y,angle)=>svg("path",{d:"M-7 -4L0 0-7 4",transform:"translate("+x+" "+y+") rotate("+angle+")",class:"nbt-stroke"});
  function preview(data,alt){
    const pic=svg("svg",{role:"img","aria-label":alt,class:"nbt-preview-art"});
    if(!data)return pic;
    const boxes=[...data.frames,...data.cards], x0=Math.min(...boxes.map(n=>n.x)),y0=Math.min(...boxes.map(n=>n.y));
    const x1=Math.max(...boxes.map(n=>n.x+n.width)),y1=Math.max(...boxes.map(n=>n.y+n.height));
    pic.setAttribute("viewBox",[x0-18,y0-18,x1-x0+36,y1-y0+36].join(" "));
    for(const f of data.frames){
      pic.append(svg("rect",{x:f.x,y:f.y,width:f.width,height:f.height,rx:9,class:"nbt-frame"}));
      pic.append(svg("text",{x:f.x+11,y:f.y+29,class:"nbt-frame-label"},short(f.title,Math.floor(f.width/9))));
    }
    const byId=new Map(data.cards.map(n=>[n.id,n]));
    for(const e of data.connections){
      const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b)continue;
      const ax=a.x+a.width/2,ay=a.y+a.height/2,bx=b.x+b.width/2,by=b.y+b.height/2,dx=bx-ax,dy=by-ay;
      if(!dx&&!dy)continue;
      const reach=n=>Math.min(.48,1/((n.shape==="diamond"?Math.abs(dx)/(n.width/2)+Math.abs(dy)/(n.height/2):Math.max(Math.abs(dx)/(n.width/2),Math.abs(dy)/(n.height/2)))));
      const f=reach(a), t=reach(b), sx=ax+dx*f,sy=ay+dy*f,tx=bx-dx*t,ty=by-dy*t;
      pic.append(svg("line",{x1:sx,y1:sy,x2:tx,y2:ty,class:"nbt-stroke"}));
      if(e.directed)pic.append(iconArrow(tx,ty,Math.atan2(dy,dx)*180/Math.PI));
      if(e.label)pic.append(svg("text",{x:(sx+tx)/2,y:(sy+ty)/2-5,class:"nbt-edge-label","text-anchor":"middle"},short(e.label,18)));
    }
    for(const n of data.cards){
      const cx=n.x+n.width/2,cy=n.y+n.height/2;
      if(n.shape==="diamond"){
        const p=[[cx,n.y],[n.x+n.width,cy],[cx,n.y+n.height],[n.x,cy]].map(a=>a.join(",")).join(" ");
        pic.append(svg("polygon",{points:p,class:"nbt-shape","data-color":n.color}));
      }else if(n.shape!=="text"){
        pic.append(svg("rect",{x:n.x,y:n.y,width:n.width,height:n.height,class:"nbt-shape","data-color":n.color,
          rx:n.shape==="terminal"?n.height/2:["rounded","sticky"].includes(n.shape)?8:2}));
      }
      const lines=n.text.split(/\r?\n/).filter(Boolean).slice(0,Math.max(1,Math.floor((n.height-18)/20)));
      for(const [i,line] of lines.entries())pic.append(svg("text",{x:n.shape==="diamond"?cx:n.x+11,y:n.shape==="diamond"?cy+4:n.y+25+20*i,
        "text-anchor":n.shape==="diamond"?"middle":"start",class:n.shape==="text"?"nbt-frame-label":"nbt-card-label"},short(line,Math.floor(n.width/(n.shape==="diamond"?12:8.6)))));
    }
    return pic;
  }
  function button(text,cls,act){
    const el=make("button",cls,text);el.type="button";el.addEventListener("click",act);return el;
  }

  const customLimits=Object.freeze({shelf:24,file:750_000,cards:64,frames:8,connections:160,groups:32});
  const baseShapes=["sticky","text","process","decision","terminal","rectangle","rounded","square","circle","ellipse","triangle","equilateral-triangle","isosceles-triangle",
    "right-triangle","diamond","trapezoid","parallelogram","pentagon","hexagon","octagon","star","cross","arrow","left-arrow","up-arrow","down-arrow","curved-arrow",
    "circular-arrow","double-arrow","cloud","heart","cylinder","cone","cube","semicircle","arc","ring","brackets","speech","thought","callout","document","folder","documents",
    "database","container","divider"];
  const validId=value=>typeof value==="string"&&/^[a-z0-9_-]{1,64}$/i.test(value);
  const titleOf=name=>typeof name==="string"?name.trim().replace(/[\r\n]/g," ").slice(0,80):"";
  const coord=v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=100_000;
  function normalizePayload(data) {
    if(!data||typeof data!=="object"||!Array.isArray(data.cards)||!data.cards.length||data.cards.length>customLimits.cards)return null;
    const records=[["frames",customLimits.frames],["connections",customLimits.connections],["groups",customLimits.groups]];
    for(const [key,max]of records)if(data[key]!=null&&(!Array.isArray(data[key])||data[key].length>max))return null;
    const shapes=new Set([...baseShapes,...(globalThis.NoteeBoxGeometry?.shapeKinds??[])]), palette=["yellow","rose","mint","lavender","blue","paper"];
    const all=new Set(), ids=new Set(), groups=[],frames=[],cards=[],connections=[], edgeKeys=new Set(),grouped=new Set();
    function unique(id){if(!validId(id)||all.has(id))return false;all.add(id);return true;}
    const size=(raw,a,b,base)=>raw==null?base:Number.isInteger(raw)&&raw>=a&&raw<=b?raw:NaN;
    for(const c of data.cards) {
      if(!c||!unique(c.id)||typeof c.text!=="string"||c.text.length>2000||!coord(c.x)||!coord(c.y)||!shapes.has(c.shape??"sticky"))return null;
      const width=size(c.width,64,4000,212),height=size(c.height,44,4000,154);
      if(!width||!height)return null;
      ids.add(c.id);
      cards.push({id:c.id,text:c.text,x:Math.round(c.x),y:Math.round(c.y),width,height,color:palette.includes(c.color)||typeof c.color==="string"&&/^#[a-f0-9]{6}$/i.test(c.color)?c.color:"paper",
        shape:c.shape??"sticky",rotation:Number.isFinite(c.rotation)?((Math.round(c.rotation)%360+540)%360)-180:null,
        format:globalThis.NoteeBoxTextStyle?.normalize?.(c.format)??null,shapeStyle:globalThis.NoteeBoxShapeStyle?.normalize?.(c.shapeStyle)??null});
    }
    for(const f of data.frames??[]){
      if(!f||!unique(f.id)||typeof f.title!=="string"||f.title.length>120||/[\r\n]/.test(f.title)||!coord(f.x)||!coord(f.y))return null;
      const width=size(f.width,160,4000,NaN),height=size(f.height,120,4000,NaN);
      if(!width||!height)return null;
      frames.push({id:f.id,title:f.title,x:Math.round(f.x),y:Math.round(f.y),width,height});
    }
    for(const e of data.connections??[]){
      if(!e||!ids.has(e.from)||!ids.has(e.to)||e.from===e.to||e.label!=null&&(typeof e.label!=="string"||e.label.length>80))return null;
      const key=e.from+":"+e.to;if(edgeKeys.has(key))return null;edgeKeys.add(key);
      connections.push({from:e.from,to:e.to,label:e.label??"",directed:e.directed===true,elbow:e.directed===true&&e.elbow===true});
    }
    for(const g of data.groups??[]){
      if(!g||!unique(g.id)||!Array.isArray(g.members)||g.members.length<2||g.members.length>cards.length||g.members.some(id=>!ids.has(id)))return null;
      for(const id of g.members){if(grouped.has(id))return null;grouped.add(id);}
      groups.push({id:g.id,members:[...g.members]});
    }
    const payload={cards,frames,connections,groups};
    return JSON.stringify(payload).length<=customLimits.file?payload:null;
  }
  function encodeTemplate(name,data){
    const payload=normalizePayload(data), title=titleOf(name);
    if(!payload||!title)return null;
    const raw=JSON.stringify({kind:"noteebox-template",version:1,name:title,payload},null,2);
    return new TextEncoder().encode(raw).byteLength<=customLimits.file?raw:null;
  }
  function decodeTemplate(raw){
    if(typeof raw!=="string"||raw.length>customLimits.file||new TextEncoder().encode(raw).byteLength>customLimits.file)return null;
    try{
      const data=JSON.parse(raw.replace(/^\uFEFF/,"")), name=titleOf(data?.name);
      if(data?.kind!=="noteebox-template"||data.version!==1||!name)return null;
      const payload=normalizePayload(data.payload);
      return payload?{name,payload}:null;
    } catch {return null;}
  }
  function customRows(value){
    if(!Array.isArray(value))return [];
    const seen=new Set(), rows=[];
    for(const entry of value.slice(0,customLimits.shelf)){
      if(!entry||!validId(entry.id)||!entry.id.startsWith("custom-")||seen.has(entry.id))continue;
      const name=titleOf(entry.name),payload=normalizePayload(entry.payload);
      if(!payload||!name)continue;seen.add(entry.id);rows.push({id:entry.id,name,payload});
    }
    return rows;
  }

  function mount(host,{lang=document.documentElement.lang,insert,getSelectionTemplate,getCustom,setCustom}={}) {
    const language=normalized(lang),c=languages[language],get=x=>x[language];
    const x=language==="ru"?{own:"Мои шаблоны",save:"Сохранить выделение",name:"Название шаблона",add:"Сохранить",cancel:"Отмена",import:"Импорт JSON",
      export:"Скачать JSON",remove:"Удалить шаблон",confirm:"Удалить этот локальный шаблон?",bad:"Не удалось прочитать локальный шаблон или превышен лимит.",
      selection:"Выдели хотя бы одну фигуру, текст или стикер. Изображения и общие данные доски в шаблон не входят.",description:"Из выделенных объектов",rejected:"Не удалось сохранить библиотеку шаблонов."}:
      {own:"My templates",save:"Save selection",name:"Template name",add:"Save",cancel:"Cancel",import:"Import JSON",
      export:"Download JSON",remove:"Delete template",confirm:"Delete this local template?",bad:"Could not read the local template, or it exceeds the size limit.",
      selection:"Select at least one shape, text block or sticky note. Images and shared board data are not included.",description:"From selected objects",rejected:"Could not save the template library."};
    const library=typeof getCustom==="function"&&typeof setCustom==="function";
    let rows=library?customRows(getCustom()):[], selection=null, session=0, draftPayload=null;
    const dialog=make("dialog","nbt-dialog");dialog.setAttribute("aria-label",c.title);
    const head=make("header","nbt-head");head.append(make("h2","",c.title),button(c.close,"nbt-button",()=>dialog.close()));
    const filters=make("div","nbt-filters"),query=make("input","nbt-control");query.type="search";
    query.placeholder=c.search;query.setAttribute("aria-label",c.search);
    const filter=make("select","nbt-control");filter.setAttribute("aria-label",c.filter);
    for(const [key,label] of Object.entries({...c.categories,...(library?{custom:x.own}:{})})){
      const option=make("option","",label);option.value=key;filter.append(option);
    }
    const input=make("input");input.type="file";input.accept=".json,application/json";input.hidden=true;
    const saveSelection=button(x.save,"nbt-button nbt-save-selection",()=>startForm());
    const upload=button(x.import,"nbt-button nbt-import",()=>input.click());
    filters.append(query,filter,saveSelection,upload,input);
    saveSelection.hidden=!library||typeof getSelectionTemplate!=="function";upload.hidden=!library;
    const naming=make("form","nbt-naming");naming.hidden=true;
    const nameInput=make("input","nbt-control");nameInput.type="text";nameInput.maxLength=80;nameInput.required=true;nameInput.placeholder=x.name;nameInput.setAttribute("aria-label",x.name);
    const storeButton=make("button","nbt-button nbt-primary",x.add);storeButton.type="submit";
    naming.append(nameInput,storeButton,button(x.cancel,"nbt-button",()=>endForm()));
    const columns=make("div","nbt-body"),list=make("div","nbt-list"),detail=make("section","nbt-detail");
    list.setAttribute("aria-label",c.title);detail.setAttribute("aria-label",c.preview);
    const name=make("h3",""),desc=make("p","nbt-muted"), art=make("div","nbt-preview"), count=make("small","nbt-muted");
    detail.append(name,desc,art,count);columns.append(list,detail);
    const footer=make("footer","nbt-footer"), status=make("p","nbt-status");status.setAttribute("role","status");
    let current=null, favorites=new Set();
    try {const ids=JSON.parse(localStorage.getItem("noteebox.template-favorites.v1")??"null");if(Array.isArray(ids))favorites=new Set(ids.filter(id=>catalog.some(x=>x.id===id)||rows.some(x=>x.id===id)));}catch{}
    const submit=button(c.insert,"nbt-button nbt-primary nbt-insert",()=>{
      const data=dataFor(current);if(!data)return;
      if(insert?.(data)===true){dialog.close();return;}
      status.textContent=c.failed;
    });
    const output=button(x.export,"nbt-button nbt-export",()=>{
      const data=dataFor(current),encoded=data&&encodeTemplate(data.title,data);
      if(!encoded){status.textContent=x.bad;return;}
      const url=URL.createObjectURL(new Blob([encoded],{type:"application/json;charset=utf-8"}));
      const link=make("a");link.href=url;link.download=data.title.replace(/[\\/:*?"<>|]/g,"_")+".noteebox-template.json";link.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    });
    const remove=button(x.remove,"nbt-button nbt-remove",()=>{
      if(!rows.some(r=>r.id===current)||!confirm(x.confirm))return;
      if(!persist(rows.filter(r=>r.id!==current)))return;
      favorites.delete(current);saveFavorites();current=null;render();
    });
    footer.append(status,remove,output,submit);dialog.append(head,filters,naming,columns,footer);host.append(dialog);
    function saveFavorites(){try{localStorage.setItem("noteebox.template-favorites.v1",JSON.stringify([...favorites]));}catch{}}
    function entries(){return [...catalog,...rows.map(row=>({id:row.id,category:"custom",title:l(row.name,row.name),desc:l(x.description,x.description)}))];}
    function dataFor(id){const row=rows.find(item=>item.id===id);return row?{...structuredClone(row.payload),title:row.name}:create(id,language);}
    function persist(next){
      if(!library||next.length>customLimits.shelf||new TextEncoder().encode(JSON.stringify(next)).byteLength>customLimits.file){status.textContent=x.bad;return false;}
      if(setCustom(next)!==true){status.textContent=x.rejected;return false;}
      rows=next;return true;
    }
    function addCustom(name,payload){
      const id="custom-"+crypto.randomUUID();
      if(!persist([...rows,{id,name,payload}]))return false;
      current=id;query.value="";filter.value="custom";render({id});return true;
    }
    function startForm(){
      if(!library)return;
      draftPayload=selection;
      if(!draftPayload){status.textContent=x.selection;return;}
      naming.hidden=false;nameInput.value="";nameInput.setCustomValidity("");nameInput.focus();
    }
    function endForm(){naming.hidden=true;draftPayload=null;saveSelection.focus();}
    naming.addEventListener("submit",event=>{
      event.preventDefault();const title=titleOf(nameInput.value);
      if(!title){nameInput.setCustomValidity(x.name);nameInput.reportValidity();return;}
      if(draftPayload&&addCustom(title,draftPayload)){naming.hidden=true;draftPayload=null;}
    });
    nameInput.addEventListener("input",()=>nameInput.setCustomValidity(""));
    input.addEventListener("change",async ()=>{
      const file=input.files?.[0],epoch=session;input.value="";if(!file)return;
      if(file.size>customLimits.file){status.textContent=x.bad;return;}
      try{
        const data=decodeTemplate(await file.text());
        if(session!==epoch||!dialog.open)return;
        if(!data){status.textContent=x.bad;return;}
        addCustom(data.name,data.payload);
      }catch{if(session===epoch&&dialog.open)status.textContent=x.bad;}
    });
    function paintDetail(){
      const selected=entries().find(t=>t.id===current), data=selected&&dataFor(current);
      name.textContent=selected?get(selected.title):c.empty;
      desc.textContent=selected?get(selected.desc):"";
      count.textContent=data?(data.frames.length+data.cards.length+data.connections.length)+" "+c.objects:"";
      art.replaceChildren();if(data)art.append(preview(data,c.preview+": "+data.title));
      submit.disabled=!data;output.disabled=!data;remove.hidden=selected?.category!=="custom";status.textContent="";
    }
    function render(focus){
      const term=query.value.trim().toLocaleLowerCase();
      const visible=entries().filter(t=>
        (filter.value==="all" || (filter.value==="favorite" ? favorites.has(t.id):filter.value===t.category)) &&
        (!term || [t.id,t.title.en,t.title.ru,t.desc.en,t.desc.ru].join(" ").toLocaleLowerCase().includes(term)));
      if(!visible.some(t=>t.id===current))current=visible[0]?.id??null;
      list.replaceChildren();
      for(const entry of visible){
        const row=make("div","nbt-row");
        const choose=button(get(entry.title),"nbt-choice",()=>{current=entry.id;render({id:entry.id});});
        choose.dataset.nbtTemplate=entry.id;choose.setAttribute("aria-pressed",String(current===entry.id));
        const star=button(favorites.has(entry.id)?"★":"☆","nbt-fav",()=>{
          if(favorites.has(entry.id))favorites.delete(entry.id);else favorites.add(entry.id);
          saveFavorites();render({id:entry.id,favorite:true});
        });
        star.dataset.nbtFavorite=entry.id;star.title=c.fav;star.setAttribute("aria-label",c.fav+": "+get(entry.title));
        star.setAttribute("aria-pressed",String(favorites.has(entry.id)));
        row.append(choose,star);list.append(row);
      }
      if(!visible.length)list.append(make("p","nbt-muted",c.empty));
      paintDetail();
      if(focus){
        const target=list.querySelector("[data-nbt-"+(focus.favorite?"favorite":"template")+'="'+focus.id+'"]');
        (target??filter).focus({preventScroll:true});
      }
    }
    query.addEventListener("input",()=>render());filter.addEventListener("change",()=>render());
    return {
      open(){
        if(dialog.open)return;session++;
        if(library)rows=customRows(getCustom());
        selection=library&&getSelectionTemplate?normalizePayload(getSelectionTemplate()):null;
        saveSelection.disabled=!selection;saveSelection.title=selection?"":x.selection;
        naming.hidden=true;draftPayload=null;query.value="";filter.value="all";render();dialog.showModal();query.focus();
      },
      close(){if(dialog.open)dialog.close();session++;}
    };
  }
  globalThis.NoteeBoxTemplates=Object.freeze({mount,create,normalizePayload,encodeTemplate,decodeTemplate,ids:Object.freeze(catalog.map(t=>t.id))});
})();
