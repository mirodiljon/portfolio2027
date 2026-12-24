/*
  Saytdagi barcha matnlar.
  MATN    – index.html dagi data-t="kalit" matnlarining [ruscha, inglizcha] tarjimasi.
            O‘zbekcha matn index.html ichida turadi.
  SOZ     – kod ishlatadigan so‘zlar: [o‘zbekcha, ruscha, inglizcha].
  LOYIHA  – loyiha sahifalari. Har bir matn: [o‘zbekcha, ruscha, inglizcha].
*/
'use strict';

const MATN = {
  skip: ['Перейти к содержанию', 'Skip to content'],
  n_home: ['Главная', 'Home'], n_about: ['Обо мне', 'About'], n_exp: ['Направления', 'Expertise'], n_proj: ['Проекты', 'Projects'],
  n_skills: ['Навыки', 'Skills'], n_teach: ['Обучение', 'Teaching'], n_goals: ['Цели', 'Goals'], n_contact: ['Контакты', 'Contact'],

  // Bosh ekran
  h_role: ['Преподаватель робототехники, инженер и разработчик', 'Robotics teacher, engineer and developer'],
  h_bio: ['Увлекаюсь созданием практических технологических решений на базе электроники, Arduino, ESP32, IoT и программирования.', 'I enjoy building practical technology with electronics, Arduino, ESP32, IoT and code.'],
  h_see: ['Смотреть проекты', 'See projects'], h_talk: ['Связаться', 'Get in touch'],
  h_hint: ['Нажмите в любое место, и робот поедет туда', 'Click anywhere on the floor and the robot drives there'],

  // Men haqimda
  a_h2: ['Я работаю на пересечении технологий, инженерии и образования', 'I work where technology, engineering and education meet'],
  a_lead: ['Моя цель: превращать технологии в практические решения, создавать новые устройства, разрабатывать программные продукты и формировать у молодого поколения инженерное мышление.', 'My goal is to turn technology into practical solutions, build new devices, develop software products and help young people learn to think like engineers.'],
  a_g1: ['Технологии', 'Technology'], a_g2: ['Инженерия', 'Engineering'], a_g3: ['Обучение', 'Education'],
  a_who: ['Преподаватель робототехники и IT, MBSI School', 'Robotics and IT teacher, MBSI School'],
  a_p1: ['В разработке ПО работаю над мобильными приложениями с помощью Flutter, Dart, Supabase и современных AI-инструментов для написания кода.', 'In software I work on mobile apps with Flutter, Dart, Supabase and modern AI coding tools.'],
  a_p2: ['В инженерии меня интересуют электронные устройства на Arduino и ESP32, сенсорные системы, автоматизация и IoT-проекты.', 'In engineering I am interested in Arduino and ESP32 devices, sensor systems, automation and IoT projects.'],
  a_p3: ['Как преподаватель робототехники стараюсь обучать учеников основам электроники, механики и программирования через практические проекты.', 'As a robotics teacher I aim to teach students the basics of electronics, mechanics and programming through hands-on projects.'],

  // Yo‘nalishlar
  e_h2: ['Шесть направлений, один рабочий стол', 'Six fields, one workbench'],
  e1_h: ['Робототехника и инженерия', 'Robotics and engineering'], e1_p: ['Работа с робототехническими системами, механическими моделями, моторами, датчиками и автоматизированными устройствами.', 'Working with robotic systems, mechanical models, motors, sensors and automated devices.'],
  e2_h: ['Проектирование печатных плат', 'PCB design'], e2_p: ['Превращение электронной схемы в печатную плату: размещение компонентов, трассировка медных дорожек и проектирование слоёв платы.', 'Turning a circuit into a printed board: placing the components, routing the copper traces and planning the layers of the board.'],
  e3_h: ['Электроника и IoT', 'Electronics and IoT'], e3_p: ['Электронные схемы, аналоговые и цифровые датчики, беспроводная связь и IoT-решения.', 'Electronic circuits, analogue and digital sensors, wireless communication and IoT solutions.'],
  e4_h: ['Разработка ПО', 'Software development'], e4_p: ['Создание мобильных приложений на Flutter и Dart, работа с бэкендом и базой данных через Supabase.', 'Building mobile apps with Flutter and Dart, working with the backend and database through Supabase.'],
  e5_h: ['AI и автоматизация', 'AI and automation'], e5_p: ['Изучение AI-инструментов, агентов для написания кода, автоматизации и компьютерного зрения, применение их в практических проектах.', 'Learning AI tools, coding agents, automation and computer vision, and applying them in practical projects.'],
  e6_h: ['Обучение робототехнике', 'Robotics education'], e6_p: ['Разработка учебных программ, практических занятий и инженерных проектов на базе LEGO WeDo, Arduino и «Знаток».', 'Developing curricula, practical lessons and engineering projects with LEGO WeDo, Arduino and Znatok.'],

  // Loyihalar
  p_h2: ['Проекты', 'Projects'],
  p_lead: ['У каждого указан реальный статус: концепт, разработка или практика.', 'Each one shows its real stage: concept, in development or hands-on practice.'],
  p_page: ['О проекте', 'Project page'],
  st_together: ['В разработке', 'In development'], st_sumo: ['Инженерный концепт, в разработке', 'Engineering concept, in development'], st_noise: ['Концепт прототипа', 'Prototype concept'],
  st_waste: ['Концепт проекта', 'Project concept'], st_sentinel: ['Концепт в разработке', 'Concept in development'], st_printing: ['Практическое направление', 'Hands-on practice'], st_education: ['Программы в разработке', 'Curriculum in development'],
  to_d: ['Личное мобильное приложение для двух близких людей. Его цель: создать для двух пользователей безопасную, удобную и приватную цифровую среду.', 'A private mobile app for two people who are close. Its aim is to give two users a safe, convenient and private digital space.'],
  to_1h: ['Код', 'Code'], to_1p: ['Одна сторона создаёт код из 6 символов. Он действует 10 минут.', 'One side creates a 6-character code. It stays valid for 10 minutes.'],
  to_2h: ['Запрос', 'Request'], to_2p: ['Вторая сторона вводит код и отправляет запрос.', 'The other side enters the code and sends a request.'],
  to_3h: ['Подтверждение', 'Approval'], to_3p: ['Связь появляется только с согласия первой стороны.', 'They are linked only if the first side agrees.'],
  to_4h: ['Чат', 'Chat'], to_4p: ['Переписку видят только эти двое.', 'Only these two people can see the messages.'],
  to_note: ['Экраны сняты с самого приложения, имена и сообщения приведены для примера.', 'The screens come from the app itself; names and messages are samples.'],
  he_h: ['Система мониторинга отопления Андижанской области', 'Andijan region heating monitoring system'],
  st_heat: ['Веб-система онлайн', 'Web system, online'],
  he_d: ['Веб-система, которая в реальном времени следит за температурой котельных и помещений области. Модули ESP32 передают показания, система сверяет их с нормой и показывает, какой котёл работает и в каком здании холодно.', 'A web system that tracks the temperature of the region’s boiler houses and building rooms in real time. ESP32 modules send the readings; the system compares them with the standard and shows which boiler is running and which building is cold.'],
  he_s1: ['Не работает', 'Not working'], he_s2: ['Средне', 'Medium'], he_s3: ['Работает', 'Active'], he_r3: ['выше 50°', 'above 50°'],
  he_off: ['Выключить котёл', 'Turn the boiler off'], he_open: ['Открыть систему', 'Open the system'],
  he_note: ['Температуры и состояния здесь условные, реальные данные в самой системе. Нажмите на любой район: его котёл выключится или включится.', 'Temperatures and states here are samples, the real data is in the system itself. Tap any district to turn its boiler off or on.'],
  be_h: ['Автоматический школьный звонок на ESP32', 'ESP32 automatic school bell'],
  st_bell: ['В разработке', 'In development'],
  be_d: ['Устройство, которое само даёт звонок по расписанию уроков. ESP32 следит за временем, включает звонок в начале и в конце урока и через несколько секунд выключает его.', 'A device that rings the bell by itself, following the lesson timetable. The ESP32 keeps track of the time, turns the bell on when a lesson starts and ends, and turns it off a few seconds later.'],
  be_btn: ['Дать звонок', 'Ring the bell'],
  be_note: ['Время ускорено, расписание и вид устройства условные. Выберите урок или нажмите на чашу звонка: он прозвенит со звуком.', 'Time runs faster here; the timetable and the look of the device are samples. Pick a lesson or tap the dome, and the bell rings out loud.'],
  su_h: ['Сумо-робот на Arduino', 'Arduino sumo robot'],
  su_d: ['Концепция робота, который с помощью датчиков находит соперника и автономно действует в пределах заданного поля.', 'A concept for a robot that uses sensors to find its opponent and moves on its own within a set arena.'],
  su_nano: ['управление', 'control'], su_pc: ['шт.', 'pcs'], su_sonar: ['поиск соперника', 'opponent detection'], su_base: ['Шасси', 'Chassis'], su_wheel: ['Колесо', 'Wheel'], su_l298: ['драйвер моторов', 'motor driver'], su_pot: ['Потенциометр', 'Potentiometer'], su_motor: ['TT DC мотор', 'TT DC motor'],
  su_in: ['В сборе', 'Assembled'], su_out: ['Разобран', 'Exploded'], su_note: ['Это 3D-модель, а не фото готового устройства.', 'This is a 3D model, not a photo of a finished device.'],
  no_h: ['Мониторинг шума на ESP32', 'ESP32 noise monitor'],
  no_d: ['IoT-система для контроля уровня шума в комнате. При достижении заданного порога она должна отправить предупреждение в Telegram.', 'An IoT system meant to track the noise level in a room and send a Telegram alert when it reaches a set limit.'],
  no_btn: ['Пошуметь', 'Make noise'], no_lim: ['Порог', 'Limit'], no_now: ['Микрофон', 'Microphone'],
  no_note: ['Нажмите на поле: звук пойдёт оттуда. Это симуляция в браузере, а не реальные измерения.', 'Tap the field and the sound starts there. This is a simulation in your browser, not a real measurement.'],
  wa_h: ['Сортировка отходов с помощью AI', 'AI-based waste classification'], wa_d: ['Концепция системы, которая распознаёт отходы с помощью камеры и разделяет их по категориям.', 'A concept for recognising waste with a camera and sorting it into categories.'],
  wa_1: ['Съёмка', 'Image acquisition'], wa_2: ['Распознавание', 'Object recognition'], wa_3: ['Классификация', 'Classification'], wa_4: ['Умное управление', 'Smart management'],
  se_d: ['Концепция портативной электронной платформы, объединяющей разные электронные модули, микроконтроллеры и программные возможности.', 'A concept for a portable electronics platform that brings different modules, microcontrollers and software together.'],
  se_m: ['Электронные модули', 'Electronic modules'], se_k: ['Корпус', 'Housing'], se_d2: ['Программный слой', 'Software layer'], se_p: ['Плата контроллера', 'Controller board'],
  pr_h: ['3D-печать и прототипирование', '3D printing and prototyping'], pr_d: ['FDM-печать механических деталей, элементов роботов и прототипов. Принтер: Creality Ender 3 V3 SE.', 'FDM printing of mechanical parts, robot components and prototypes. Printer: Creality Ender 3 V3 SE.'], pr_l: ['Слой', 'Layer'],
  ed_h: ['Учебные программы по робототехнике', 'Robotics education programs'], ed_d: ['Учебные программы по робототехнике и инженерии для учеников разного возраста: LEGO WeDo, Arduino и «Знаток».', 'Robotics and engineering curricula for students of different ages: LEGO WeDo, Arduino and Znatok.'],
  ed_1: ['72 темы', '72 topics'], ed_2h: ['Arduino, 5 класс', 'Arduino, grade 5'], ed_2: ['64 темы', '64 topics'], ed_3h: ['Arduino, 6 класс', 'Arduino, grade 6'], ed_3: ['64 темы', '64 topics'], ed_note: ['Каждая клавиша соответствует одной теме.', 'Each key is one topic.'],

  // Ko‘nikmalar
  sk_h2: ['Мои навыки на одной плате', 'My skills on one board'],
  sk_lead: ['На каждом выводе один инструмент, которым я пользуюсь или который изучаю.', 'Each pin carries one tool that I use or am learning.'],
  sk_g1: ['Языки программирования', 'Programming languages'], sk_g2: ['Железо и embedded', 'Hardware and embedded'], sk_g3: ['Программы и фреймворки', 'Software and frameworks'], sk_g4: ['Операционные системы', 'Operating systems'], sk_g5: ['AI-инструменты', 'AI tools'], sk_g6: ['Другие технологии', 'Other technologies'],
  sk_sens: ['Датчики и актуаторы', 'Sensors and actuators'], sk_drv: ['Драйверы моторов', 'Motor drivers'], sk_proto: ['Прототипирование схем', 'Electronic prototyping'], sk_3d: ['3D-печать', '3D printing'], sk_net: ['Компьютерные сети', 'Computer networking'], sk_lin: ['Администрирование Linux', 'Linux administration'], sk_ai: ['Разработка с AI', 'AI-assisted development'], sk_cv: ['Компьютерное зрение (изучаю)', 'Computer vision (learning)'], sk_gnd: ['GND: постоянная учёба', 'GND: always learning'],

  // Ta’lim
  te_h2a: ['Учимся, собирая.', 'Learn by building.'], te_h2b: ['Понимаем, пробуя.', 'Understand by experimenting.'], te_h2c: ['Изобретаем, создавая.', 'Innovate by creating.'],
  te_p: ['В обучении робототехнике я уделяю внимание соединению теории с практикой. Считаю важным, чтобы ученики не повторяли готовые модели, а думали самостоятельно, проектировали, экспериментировали и создавали собственные устройства.', 'In teaching robotics I focus on combining theory with hands-on practice. I believe students should think for themselves, design, experiment and build their own devices rather than copy ready-made models.'],
  te_1: ['Понять проблему', 'Understand the problem'], te_2: ['Придумать идею', 'Develop an idea'], te_3: ['Спроектировать устройство или модель', 'Design the device or model'], te_4: ['Собрать и запрограммировать', 'Build and program'], te_5: ['Испытать', 'Test'], te_6: ['Проанализировать и улучшить', 'Analyse and improve'],
  te_ah: ['Чему я обучаю', 'What I teach'],
  te_a: ['Робототехника LEGO WeDo, программирование Arduino, основы электроники, инженерная механика, инженерные проекты, датчики и микроконтроллеры, решение практических задач.', 'LEGO WeDo robotics, Arduino programming, basic electronics, mechanical engineering, engineering projects, sensors and microcontrollers, practical problem solving.'],

  // Maqsadlar
  go_h2: ['Мои следующие цели', 'My next goals'],
  go_v: ['Я хочу превращать идеи в практические технологии и создавать решения, которые приносят реальную пользу.', 'My vision is to transform ideas into practical technologies and build solutions that make a real difference.'],
  go_g1: ['Инженерия', 'Engineering'], go_g2: ['Программные продукты', 'Software products'], go_g3: ['Образование', 'Education'],
  go_1: ['Разрабатывать сложные робототехнические системы', 'Develop complex robotic systems'], go_2: ['Создавать профессиональные IoT-устройства на Arduino и ESP32', 'Build professional IoT devices on Arduino and ESP32'], go_3: ['Объединять AI и компьютерное зрение со встраиваемыми системами', 'Combine AI and computer vision with embedded systems'], go_4: ['Превратить Together в полноценный продукт', 'Turn Together into a complete product'], go_5: ['Расширять портфель собственных программных продуктов и инженерных проектов', 'Grow my portfolio of software products and engineering projects'], go_6: ['Развивать возможности 3D-печати и прототипирования', 'Expand my 3D printing and prototyping capabilities'], go_7: ['Создавать современные учебные программы по робототехнике', 'Create modern robotics curricula'], go_8: ['Готовить молодых инженеров и изобретателей', 'Train young engineers and inventors'], go_9: ['Совершенствовать процессы разработки ПО с помощью AI', 'Improve software development processes with AI'],

  ro_sim: ['Симуляция в браузере', 'Browser simulation'], ro_a: ['Робот', 'Robot'], ro_b: ['Карта', 'Map'],
  ro_1: ['ближайшее препятствие', 'nearest obstacle'], ro_2: ['положение', 'position'], ro_3: ['карта', 'map'], ro_4: ['скорость', 'speed'],
  ro_hint: ['Выберите цель ниже или нажмите в любое место комнаты: робот сам найдёт путь и поедет туда.', 'Pick a goal below or click anywhere in the room: the robot finds its own way there.'],
  ro_h: ['Мобильный робот на ROS', 'A mobile robot running on ROS'], ro_st: ['Запланировано', 'Planned'],
  ro_p: ['Мой следующий шаг к сложным робототехническим системам: самоходный робот на базе ROS (Robot Operating System). Лидар измеряет комнату, робот строит карту, рассчитывает путь и, объезжая препятствия, приезжает в заданную точку.', 'My next step towards complex robotic systems: a self-driving robot built on ROS (Robot Operating System). A lidar measures the room, the robot draws a map, plans a path and drives around obstacles to the chosen spot.'],
  ro_note: ['Сцена выше: симуляция в браузере. Измерения лидара, карта и путь рассчитываются прямо на этой странице. Это не реальное устройство.', 'The scene above is a simulation in your browser: the lidar readings, map and path are calculated on this page. It is not a real device.'],
  ro_n1: ['измеряет расстояния', 'measures distances'], ro_n2: ['строит карту', 'draws the map'], ro_n3h: ['Навигация', 'Navigation'], ro_n3: ['находит путь', 'finds the path'], ro_n4h: ['Управление', 'Control'], ro_n4: ['задаёт скорость', 'sets the speed'], ro_n5h: ['Моторы', 'Motors'], ro_n5: ['едут и сообщают пройденный путь', 'drive and report the distance covered'],

  // Aloqa
  co_h2: ['Давайте создадим вместе что-\u2060то стоящее', 'Let’s build something meaningful together'],
  co_p: ['Приглашаю к сотрудничеству и новым возможностям в робототехнике, инженерии, программировании и технологических проектах.', 'I am open to collaboration and new opportunities in robotics, engineering, programming and technology projects.'],
  co_name: ['Ваше имя', 'Your name'], co_tel: ['Номер телефона', 'Phone number'], co_msg: ['О вашем проекте', 'About your project'], co_send: ['Отправить сообщение', 'Send message'],
  co_note: ['Сообщение придёт прямо мне в Telegram. На сайте ваши данные не сохраняются.', 'Your message goes straight to my Telegram. The site does not store your details.'],
  co_tg: ['Открыть в Telegram', 'Open in Telegram'], co_copy: ['Скопировать', 'Copy message'], co_ok: ['Сообщение отправлено', 'Message sent'], co_more: ['Написать ещё', 'Write another message'], co_void: ['Оставьте пустым', 'Leave this empty'],
  so_h2: ['Социальные сети', 'Social media'], so_kn: ['Telegram-канал', 'Telegram channel'],
  so_tg: ['Напишите мне', 'Message me'], so_kd: ['О робототехнике', 'About robotics'], so_ig: ['Личная страница', 'My personal page'], so_gh: ['Код моих проектов', 'Code of my projects']
};

const SOZ = {
  sarlavha: ['Mirodil Qosimov: robototexnika o‘qituvchisi, muhandis va dasturchi', 'Mirodil Qosimov: преподаватель робототехники, инженер и разработчик', 'Mirodil Qosimov: robotics teacher, engineer and developer'],
  tavsif: ['Mirodil Qosimov: robototexnika o‘qituvchisi, muhandis va dasturchi. Arduino, ESP32, IoT va Flutter loyihalari, robototexnika ta’limi.', 'Mirodil Qosimov: преподаватель робототехники, инженер и разработчик. Проекты на Arduino, ESP32, IoT и Flutter, обучение робототехнике.', 'Mirodil Qosimov: robotics teacher, engineer and developer. Arduino, ESP32, IoT and Flutter projects, robotics education.'],
  n_home: ['Bosh sahifa', 'Главная', 'Home'],
  tun: ['Tungi rejim', 'Тёмная тема', 'Dark mode'], kun: ['Yorug‘ rejim', 'Светлая тема', 'Light mode'], menyu: ['Menyu', 'Меню', 'Menu'],
  robot: ['3D robot. Strelka tugmalari bilan boshqaring yoki maydonga bosing', '3D-робот. Управляйте стрелками или нажмите на поле', '3D robot. Drive it with the arrow keys or click the floor'],
  portret: ['Mirodil Qosimov: qora kostyum va oq ko‘ylakda, kameraga qarab turibdi', 'Mirodil Qosimov в чёрном костюме и белой рубашке смотрит в камеру', 'Mirodil Qosimov in a black suit and white shirt, looking at the camera'],
  ro_view: ['Ko‘rinish', 'Вид', 'View'], ro_plan: ['Yo‘l hisoblanmoqda', 'Рассчитывает путь', 'Planning the path'], ro_go: ['Harakatda', 'В пути', 'Driving'], ro_done: ['Yetib keldi', 'На месте', 'Arrived'],
  su_k: ['Robotni qismlarga ajratish', 'Разобрать робота на части', 'Take the robot apart'],
  tgmsg: ['Shovqin chegaradan oshdi: {a} (chegara {b})', 'Шум превысил порог: {a} (порог {b})', 'Noise went over the limit: {a} (limit {b})'],
  koprik: [
    ['Mashina narigi tomonga o‘tishi kerak, lekin yo‘l yo‘q.', 'Машинке нужно на другую сторону, но дороги нет.', 'The car has to get across, but there is no road.'],
    ['Nima yordam beradi? Bir nechta variantni chizamiz.', 'Что поможет? Рисуем несколько вариантов.', 'What could help? We sketch a few options.'],
    ['Masofani o‘lchab, ko‘prikni loyihalaymiz.', 'Измеряем расстояние и проектируем мост.', 'We measure the gap and design the bridge.'],
    ['Ko‘prikni yig‘amiz, mashinani dasturlaymiz.', 'Собираем мост, программируем машинку.', 'We build the bridge and program the car.'],
    ['Sinaymiz: ko‘prik o‘rtasidan egildi.', 'Испытываем: мост прогнулся посередине.', 'We test it: the bridge sags in the middle.'],
    ['Sababini topib, tayanch qo‘shamiz. Endi mashina o‘tdi.', 'Находим причину и добавляем опору. Теперь машинка проехала.', 'We find the cause and add a support. Now the car crosses.']
  ],
  bosh_ism: ['Ismingizni yozing.', 'Напишите ваше имя.', 'Please write your name.'], bosh_xabar: ['Loyihangiz haqida yozing.', 'Расскажите о вашем проекте.', 'Please tell me about your project.'],
  bosh_tel: ['Telefon raqamingizni yozing.', 'Напишите номер телефона.', 'Please write your phone number.'], xato_tel: ['Raqam to‘liq emas. Masalan: +998\u00a090\u00a0123\u00a045\u00a067', 'Номер неполный. Например: +998\u00a090\u00a0123\u00a045\u00a067', 'This number looks incomplete. Example: +998\u00a090\u00a0123\u00a045\u00a067'],
  ketyapti: ['Yuborilmoqda', 'Отправляется', 'Sending'], yetdi: ['Rahmat, {ism}. Xabaringiz va {tel} raqamingiz menga yetib keldi.', 'Спасибо, {ism}. Я получил ваше сообщение и номер {tel}.', 'Thank you, {ism}. I have received your message and your number {tel}.'],
  ketmadi: ['Xabar yuborilmadi. Yozganlaringiz joyida turibdi, ularni Telegram orqali o‘zingiz yuborishingiz mumkin.', 'Сообщение не отправлено. Всё написанное на месте, его можно отправить самостоятельно через Telegram.', 'The message was not sent. Everything you wrote is still here, and you can send it yourself through Telegram.'],
  tg_yubor: ['Telegram orqali yuborish', 'Отправить через Telegram', 'Send via Telegram'],
  tg_izoh: ['Xabar Telegramda tayyor holda ochiladi, yuborish tugmasini o‘sha yerda bosasiz.', 'Сообщение откроется в Telegram уже готовым, останется нажать «Отправить».', 'The message opens in Telegram ready to go; you press Send there.'],
  kop_xabar: ['Ketma-ket juda ko‘p xabar yuborildi. Bir daqiqadan keyin qayta urinib ko‘ring.', 'Слишком много сообщений подряд. Попробуйте ещё раз через минуту.', 'Too many messages in a row. Please try again in a minute.'],
  salom: ['Salom! Men {ism}. Telefon raqamim: {tel}.', 'Здравствуйте! Меня зовут {ism}. Мой телефон: {tel}.', 'Hello! My name is {ism}. My phone number: {tel}.'],
  nusxa: ['Nusxa olindi. Uni Telegramga joylab yuborishingiz mumkin.', 'Скопировано. Вставьте текст в Telegram и отправьте.', 'Copied. Paste it into Telegram and send.'],
  nusxa_yoq: ['Nusxa olinmadi. Matnni belgilab, o‘zingiz nusxalang.', 'Не удалось скопировать. Выделите текст и скопируйте вручную.', 'Could not copy. Select the text and copy it yourself.'],
  oldingi: ['Oldingi loyiha', 'Предыдущий проект', 'Previous project'], soha: ['Yo‘nalish', 'Направление', 'Field'], tex: ['Texnologiyalar', 'Технологии', 'Built with'],
  ortga: ['Barcha loyihalar', 'Все проекты', 'All projects'], keyingi: ['Keyingi loyiha', 'Следующий проект', 'Next project'], kod: ['Kodni GitHub’da ko‘rish', 'Код на GitHub', 'View the code on GitHub'],
  maqsad: ['Maqsad', 'Цель', 'Goal'], tuzilma: ['Tuzilma', 'Структура', 'Structure'], qismlar: ['Rejalashtirilgan komponentlar', 'Планируемые компоненты', 'Planned components'],
  isi: [['Ishlamayapti', 'O‘rta', 'Faol'], ['Не работает', 'Средне', 'Работает'], ['Not working', 'Medium', 'Active']],
  kot0: ['Kotyolni yoqish', 'Включить котёл', 'Turn the boiler on'], kot1: ['Kotyolni o‘chirish', 'Выключить котёл', 'Turn the boiler off'],
  dars: [['', '-dars'], ['', ' урок'], ['Lesson ', '']],
  be_ring: ['Qo‘ng‘iroq chalinmoqda', 'Звенит звонок', 'The bell is ringing'], be_rest: ['Tanaffus', 'Перемена', 'Break'], be_end: ['Darslar tugadi', 'Уроки закончились', 'Lessons are over'],
  be_next: ['Keyingi qo‘ng‘iroq {t}', 'Следующий звонок в {t}', 'Next bell at {t}'],
  chap: ['Chap', 'Слева', 'Left'], old: ['Old', 'Спереди', 'Front'], ong: ['O‘ng', 'Справа', 'Right'], sm: ['sm', 'см', 'cm'], yoq: ['yo‘q', 'нет', 'none']
};

// qisqa: karusel ustidagi qatorda turadigan nomi (yozilmasa, to‘liq nomi olinadi)
const LOYIHA = {
  together: {
    stage: 'together', nom: ['Together'], holat: 'st_together', led: 'dev', soha: ['Mobil dasturlash', 'Мобильная разработка', 'Mobile development'], tex: ['Flutter', 'Dart', 'Supabase', 'PostgreSQL'], d: 'to_d', git: 'https://github.com/mirodiljon/togetherapp',
    maqsad: ['Ikki foydalanuvchi uchun yopiq raqamli makon: ulanish ham, uzilish ham faqat ikki tomon roziligi bilan.', 'Закрытое цифровое пространство для двоих: и связь, и её разрыв только с согласия обеих сторон.', 'A closed digital space for two: both linking and unlinking need the consent of both sides.'],
    bloklar: [
      { h: ['Kodda bor', 'Уже есть в коде', 'Already in the code'], ul: [
        ['6 belgili taklif kodi orqali bog‘lanish, faqat ikki tomon roziligi bilan', 'Соединение по коду приглашения из 6 символов, только с согласия обеих сторон', 'Pairing by a 6-character invite code, only with both sides’ consent'],
        ['Real vaqtdagi shaxsiy suhbat va o‘qilganlik belgisi', 'Личный чат в реальном времени с отметками о прочтении', 'Private real-time chat with read receipts'],
        ['Rasm va video yuborish', 'Отправка фото и видео', 'Sending photos and videos'],
        ['Rozilik asosida joylashuvni ulashish', 'Передача геопозиции с согласия', 'Consent-based location sharing'],
        ['Birgalikdagi xotiralar galereyasi', 'Общая галерея воспоминаний', 'A shared gallery of memories'],
        ['Aloqani uzish uchun ham ikki tomon roziligi', 'Разрыв связи тоже требует согласия обеих сторон', 'Unpairing also needs both sides’ consent'],
        ['Yorug‘ va tungi rejim', 'Светлая и тёмная темы', 'Light and dark mode']] },
      { h: ['Rejada', 'В планах', 'Planned'], plan: true, ul: [
        ['Birgalikdagi kundalik', 'Общий дневник', 'A shared diary'],
        ['Online holat', 'Статус «в сети»', 'Online presence'],
        ['Muhim bildirishnomalar', 'Важные уведомления', 'Important notifications'],
        ['Rozilik asosidagi videoqo‘ng‘iroq', 'Видеозвонок по согласию', 'Consent-based video calls'],
        ['iOS versiyasi. Dastlab Android MVP', 'Версия для iOS. Сначала Android MVP', 'An iOS version, after the Android MVP']] },
      { h: ['Arxitektura', 'Архитектура', 'Architecture'], wide: true, flow: [
        { b: ['Ilova'  , 'Приложение', 'App'], s: ['Flutter, Dart'] }, { two: true }, { nest: ['Supabase'], items: [['Auth', ['kirish va ro‘yxatdan o‘tish', 'вход и регистрация', 'sign-in and sign-up']], ['PostgreSQL', ['ma’lumotlar bazasi', 'база данных', 'database']], ['Realtime', ['suhbat yangilanishlari', 'обновления чата', 'chat updates']], ['Storage', ['rasm va videolar', 'фото и видео', 'photos and videos']]] }] },
      { h: ['Soft Lavender palitrasi', 'Палитра Soft Lavender', 'Soft Lavender palette'], wide: true, swatch: [['#8B78D6', '#0d0a16', ['Asosiy', 'Основной', 'Primary']], ['#F8F7FC', '#24212e', ['Fon', 'Фон', 'Background']], ['#FFFFFF', '#24212e', ['Oq', 'Белый', 'White']], ['#211F2B', '#f5f3fa', ['Tungi sirt', 'Тёмная поверхность', 'Dark surface']], ['#14131B', '#f5f3fa', ['Tungi fon', 'Тёмный фон', 'Dark background']]] }
    ]
  },
  heat: {
    stage: 'heat', nom: 'he_h', qisqa: ['Issiqlik monitoringi', 'Мониторинг отопления', 'Heating monitoring'], holat: 'st_heat', led: 'work', soha: ['IoT va real vaqt monitoringi', 'IoT и мониторинг в реальном времени', 'IoT and real-time monitoring'], tex: ['ESP32'], d: 'he_d', sayt: 'https://issiqlik.yaxshihayot.uz',
    maqsad: ['Viloyatdagi qozonxonalar holatini bitta ekranda ko‘rsatish.', 'Показывать состояние котельных области на одном экране.', 'To show the state of the region’s boiler houses on one screen.'],
    bloklar: [
      { h: ['Tizim sxemasi', 'Схема системы', 'System diagram'], wide: true, flow: [
        { col: [['Qozonxonaga kirish va chiqish suvi', 'Вода на входе и выходе котельной', 'Boiler water, in and out'], ['Bino xonalari', 'Помещения зданий', 'Building rooms']] }, {},
        { b: ['ESP32 modullari', 'Модули ESP32', 'ESP32 modules'], s: ['haroratni yuboradi', 'передают температуру', 'send the temperature'], y: 1 }, {},
        { b: ['Veb-tizim', 'Веб-система', 'Web system'], s: ['me’yor bilan solishtiradi', 'сверяет с нормой', 'compares with the standard'] }, {},
        { b: ['Bitta ekran', 'Один экран', 'One screen'], s: ['holatni real vaqtda ko‘rsatadi', 'показывает состояние сразу', 'shows the state in real time'] }] },
      { h: ['Holat qanday aniqlanadi', 'Как определяется состояние', 'How the state is decided'], rows: [
        [['Faol', 'Работает', 'Active'], ['50 °C va undan yuqori', '50 °C и выше', '50 °C and above']],
        [['O‘rta', 'Средне', 'Medium'], ['40 dan 50 °C gacha', 'от 40 до 50 °C', '40 to 50 °C']],
        [['Ishlamayapti', 'Не работает', 'Not working'], ['20 dan 40 °C gacha', 'от 20 до 40 °C', '20 to 40 °C']],
        [['Aloqa yo‘q', 'Нет связи', 'No connection'], ['moduldan ma’lumot kelmayapti', 'модуль не передаёт данные', 'the module sends no data']]] },
      { h: ['Qamrovi', 'Охват', 'Coverage'], rows: [
        [['16'], ['tuman va shahar', 'районов и городов', 'districts and cities']],
        [['60 °C'], ['me’yoriy harorat', 'нормативная температура', 'standard temperature']],
        [['24/7'], ['uzluksiz nazorat', 'непрерывный контроль', 'round-the-clock monitoring']]] },
      { h: ['Tizimning ochiq sahifasi', 'Открытая страница системы', 'The system’s public page'], wide: true, img: ['img/heat/page.webp', 1392, 1066],
        alt: ['Tizimning kirish sahifasi: Hududlardagi qozonxonalar bitta ekranda, harorat shkalasi va uchta asosiy ko‘rsatkich', 'Страница входа в систему: шкала температур и три ключевых показателя', 'The system’s entry page with a temperature scale and three key figures'],
        cap: ['Kirish sahifasidan olingan rasm. Ichki bo‘limlar login bilan himoyalangan, shuning uchun bu yerda ko‘rsatilmagan.', 'Снимок страницы входа. Внутренние разделы защищены логином, поэтому здесь не показаны.', 'A picture of the entry page. The inner sections are behind a login, so they are not shown here.'] },
      { h: ['3D xarita haqida', 'О 3D-карте', 'About the 3D map'], wide: true, p: ['Tuman chegaralari: geoBoundaries (manba: UN OCHA ROCCA), CC BY 3.0 IGO, soddalashtirilgan. Xaritadagi qozonxonalar, harorat va holatlar namuna.', 'Границы районов: geoBoundaries (источник: UN OCHA ROCCA), CC BY 3.0 IGO, упрощены. Котельные, температуры и состояния на карте условные.', 'District borders: geoBoundaries (source: UN OCHA ROCCA), CC BY 3.0 IGO, simplified. The boiler houses, temperatures and states on the map are samples.'] }
    ]
  },
  bell: {
    stage: 'bell', nom: 'be_h', qisqa: ['Avtoqo‘ng‘iroq', 'Школьный звонок', 'School bell'], holat: 'st_bell', led: 'dev', soha: ['Elektronika va avtomatlashtirish', 'Электроника и автоматизация', 'Electronics and automation'], tex: ['ESP32'], d: 'be_d',
    maqsad: ['Dars va tanaffuslarni jadval bo‘yicha, odam aralashuvisiz e’lon qilish.', 'Объявлять уроки и перемены по расписанию, без участия человека.', 'To announce lessons and breaks on schedule, without anyone having to press a button.'],
    bloklar: [
      { h: ['Qo‘ng‘iroq qanday chalinadi', 'Как срабатывает звонок', 'How the bell rings'], wide: true, flow: [
        { col: [['Dars jadvali', 'Расписание уроков', 'Lesson timetable'], ['Joriy vaqt', 'Текущее время', 'Current time']] }, {},
        { y: 1, b: ['ESP32'], s: ['vaqtni jadval bilan solishtiradi', 'сверяет время с расписанием', 'compares the time with the timetable'] }, {},
        { b: ['Rele', 'Реле', 'Relay'], s: ['tokni ulaydi va uzadi', 'включает и выключает ток', 'switches the current on and off'] }, {},
        { b: ['Elektr qo‘ng‘iroq', 'Электрический звонок', 'Electric bell'], s: ['dars va tanaffusni e’lon qiladi', 'объявляет урок и перемену', 'announces lessons and breaks'] }] },
      { h: ['Qurilmaning vazifalari', 'Задачи устройства', 'What the device has to do'], ul: [
        ['Vaqtni uzluksiz kuzatib borish', 'Постоянно следить за временем', 'Keep track of the time without stopping'],
        ['Dars boshlanishi va tugashini jadvaldan aniqlash', 'Определять по расписанию начало и конец урока', 'Find the start and end of each lesson in the timetable'],
        ['Belgilangan daqiqada qo‘ng‘iroqni yoqish', 'В нужную минуту включать звонок', 'Turn the bell on at the set minute'],
        ['Bir necha soniyadan keyin uni o‘chirish', 'Через несколько секунд выключать его', 'Turn it off again a few seconds later']] },
      { h: ['Modeldagi qo‘ng‘iroq qanday ishlaydi', 'Как работает звонок на модели', 'How the bell in the model works'], p: ['Elektromagnit yakorni tortadi va bolg‘acha gumbazga uriladi. Shu payt kontakt uziladi, prujina yakorni qaytaradi, kontakt yana ulanadi. Rele tokni uzmaguncha bu takrorlanaveradi.', 'Электромагнит притягивает якорь, и молоточек бьёт по чаше. В этот момент контакт размыкается, пружина возвращает якорь, контакт замыкается снова. Так повторяется, пока реле не отключит ток.', 'The electromagnet pulls the armature and the hammer strikes the dome. At that moment the contact opens, the spring returns the armature and the contact closes again. This repeats until the relay cuts the current.'] },
      { h: ['3D model haqida', 'О 3D-модели', 'About the 3D model'], wide: true, p: ['Model g‘oyani va ishlash tartibini ko‘rsatadi, tayyor qurilmaning fotosurati emas. Platadagi qismlar, ularning joylashuvi va dars jadvali namuna.', 'Модель показывает идею и принцип работы, это не фото готового устройства. Детали на плате, их расположение и расписание уроков условные.', 'The model shows the idea and how it works; it is not a photo of a finished device. The parts on the board, their layout and the lesson timetable are samples.'] }
    ]
  },
  sumo: {
    stage: 'sumo', nom: 'su_h', qisqa: ['Sumo robot', 'Сумо-робот', 'Sumo robot'], holat: 'st_sumo', led: 'dev', soha: ['Robototexnika va embedded tizimlar', 'Робототехника и встраиваемые системы', 'Robotics and embedded systems'], tex: ['Arduino Nano', 'L298N', 'HC-SR04', 'DC motor'], d: 'su_d',
    maqsad: ['Sensorlar, motor boshqaruvi va avtonom robot harakatini yagona tizimga birlashtirish.', 'Объединить датчики, управление моторами и автономное движение робота в одну систему.', 'To bring sensors, motor control and autonomous movement together in one system.'],
    bloklar: [
      { h: ['Signal qanday o‘tadi', 'Как проходит сигнал', 'How the signal flows'], wide: true, flow: [
        { col: [['HC-SR04, 3 ta', 'HC-SR04, 3 шт.', '3 × HC-SR04'], ['Potensiometr', 'Потенциометр', 'Potentiometer']] }, {}, { y: 1, b: ['Arduino Nano'], s: ['boshqaruv dasturi', 'программа управления', 'control program'] }, {}, { b: ['L298N'], s: ['motor drayveri', 'драйвер моторов', 'motor driver'] }, {}, { b: ['TT DC motor'], s: ['200 RPM, 68 mm'] }] },
      { h: ['Sensorlar raqibni qanday ko‘radi', 'Как датчики видят соперника', 'How the sensors see the opponent'], wide: true, arena: true, p: ['Raqibni maydonda suring. Sensor uni ko‘rsa, robot o‘sha tomonga buriladi. Bu soddalashtirilgan ko‘rsatma, real sinov emas.', 'Двигайте соперника по рингу. Если датчик его видит, робот поворачивается в ту сторону. Это упрощённая демонстрация, а не реальные испытания.', 'Move the opponent around the ring. When a sensor sees it, the robot turns that way. This is a simplified demo, not a real test.'] }
    ]
  },
  noise: {
    stage: 'noise', nom: 'no_h', qisqa: ['Shovqin monitoringi', 'Мониторинг шума', 'Noise monitor'], holat: 'st_noise', led: 'idea', soha: ['IoT va aqlli monitoring', 'IoT и умный мониторинг', 'IoT and smart monitoring'], tex: ['ESP32', 'MAX4466', 'Telegram Bot'], d: 'no_d',
    maqsad: ['Real vaqt rejimida shovqin monitoringini amalga oshirish.', 'Отслеживать уровень шума в реальном времени.', 'To monitor noise in real time.'],
    bloklar: [
      { h: ['Tizim sxemasi', 'Схема системы', 'System diagram'], wide: true, flow: [
        { b: ['MAX4466'], s: ['mikrofon moduli', 'модуль микрофона', 'microphone module'] }, { em: ['G34 pini', 'вывод G34', 'pin G34'] }, { y: 1, b: ['ESP32 DevKit'], s: ['36 pin', '36 выводов', '36 pins'] }, { em: ['Wi-Fi'] }, { b: ['Telegram Bot'], s: ['ogohlantirish', 'предупреждение', 'alert'] }, {}, { b: ['Telefon', 'Телефон', 'Phone'] }] },
      { h: ['Asosiy vazifalar', 'Основные задачи', 'Main tasks'], ul: [
        ['Mikrofon orqali audio signalni qabul qilish', 'Принимать аудиосигнал с микрофона', 'Receive the audio signal from the microphone'],
        ['Signal darajasini dasturiy qayta ishlash', 'Программно обрабатывать уровень сигнала', 'Process the signal level in software'],
        ['Shovqin darajasini kuzatish', 'Следить за уровнем шума', 'Track the noise level'],
        ['Belgilangan chegaraga yetganda Telegram xabari yuborish', 'Отправлять сообщение в Telegram при достижении порога', 'Send a Telegram message when the limit is reached']] },
      { h: ['Komponentlar', 'Компоненты', 'Components'], plan: true, ul: [
        ['ESP32 DevKit, 36 pin', 'ESP32 DevKit, 36 выводов', 'ESP32 DevKit, 36 pins'], ['MAX4466 mikrofon moduli', 'Модуль микрофона MAX4466', 'MAX4466 microphone module'],
        ['Analog kirish: G34 pinidan foydalanish rejasi', 'Аналоговый вход: план использовать вывод G34', 'Analogue input: pin G34 is planned'], ['Telegram Bot integratsiyasi', 'Интеграция с Telegram Bot', 'Telegram Bot integration']] }
    ]
  },
  waste: {
    stage: 'waste', nom: 'wa_h', qisqa: ['Chiqindi saralash', 'Сортировка отходов', 'Waste sorting'], holat: 'st_waste', led: 'idea', soha: ['Sun’iy intellekt va kompyuter ko‘rishi', 'Искусственный интеллект и компьютерное зрение', 'Artificial intelligence and computer vision'], tex: ['ESP32-CAM', 'Computer Vision', 'AI'], d: 'wa_d',
    maqsad: ['Sun’iy intellekt va kompyuter ko‘rishi yordamida chiqindilarni saralash jarayonini avtomatlashtirish.', 'Автоматизировать сортировку отходов с помощью искусственного интеллекта и компьютерного зрения.', 'To automate waste sorting with artificial intelligence and computer vision.'],
    bloklar: [
      { h: ['To‘rt yo‘nalish', 'Четыре направления', 'Four parts of the idea'], wide: true, flow: [
        { b: ['Tasvir olish', 'Съёмка', 'Image acquisition'], s: ['ESP32-CAM'] }, {}, { b: ['Obyektni tanish', 'Распознавание объекта', 'Object recognition'], s: ['kompyuter ko‘rishi', 'компьютерное зрение', 'computer vision'] }, {}, { b: ['Toifalash', 'Классификация', 'Classification'], s: ['AI model', 'AI-модель', 'AI model'] }, {}, { y: 1, b: ['Aqlli boshqaruv', 'Умное управление', 'Smart management'], s: ['chiqindilarni saralash', 'сортировка отходов', 'waste sorting'] }] },
      { h: ['Hozirgi holat', 'Текущее состояние', 'Where it stands'], wide: true, p: ['Loyiha konsept bosqichida. Animatsiyadagi toifalar namuna sifatida olingan. Model nomi va aniqlik ko‘rsatkichlari faqat real sinovlardan keyin yoziladi.', 'Проект на стадии концепта. Категории в анимации условные. Название модели и показатели точности появятся только после реальных испытаний.', 'The project is at the concept stage. The categories in the animation are examples. The model name and accuracy figures will be added only after real tests.'] }
    ]
  },
  sentinel: {
    stage: 'sentinel', nom: ['Sentinel X1'], holat: 'st_sentinel', led: 'idea', soha: ['Embedded tizimlar va elektronika', 'Встраиваемые системы и электроника', 'Embedded systems and electronics'], tex: [], d: 'se_d',
    maqsad: ['Modulli elektron qurilma arxitekturasini ishlab chiqish va embedded tizimlar sohasida tajriba orttirish.', 'Разработать архитектуру модульного электронного устройства и набраться опыта во встраиваемых системах.', 'To develop a modular device architecture and gain experience in embedded systems.'],
    bloklar: [
      { h: ['Modulli arxitektura', 'Модульная архитектура', 'Modular architecture'], wide: true, flow: [
        { b: ['Elektron modullar', 'Электронные модули', 'Electronic modules'], s: ['almashtiriladigan qismlar', 'сменные части', 'interchangeable parts'] }, { two: true }, { y: 1, b: ['Mikrokontroller', 'Микроконтроллер', 'Microcontroller'], s: ['yagona platforma', 'единая платформа', 'one platform'] }, { two: true }, { b: ['Dasturiy qatlam', 'Программный слой', 'Software layer'], s: ['umumiy boshqaruv', 'общее управление', 'shared control'] }] },
      { h: ['Hozirgi holat', 'Текущее состояние', 'Where it stands'], wide: true, p: ['Qurilma konsept bosqichida. Chizma g‘oyani ko‘rsatadi, tayyor mahsulotni emas. Funksiyalar ro‘yxati ular amalda ishlab chiqilgandan keyin yoziladi.', 'Устройство на стадии концепта. Чертёж показывает идею, а не готовый продукт. Список функций появится после того, как они будут реализованы на практике.', 'The device is at the concept stage. The drawing shows the idea, not a finished product. Functions will be listed once they have actually been built.'] }
    ]
  },
  education: {
    stage: 'education', nom: 'ed_h', qisqa: ['O‘quv dasturlari', 'Учебные программы', 'Curricula'], holat: 'st_education', led: 'dev', soha: ['Ta’lim va muhandislik', 'Образование и инженерия', 'Education and engineering'], tex: ['LEGO WeDo', 'Arduino', 'Znatok'], d: 'ed_d',
    maqsad: ['O‘quvchilarda algoritmik fikrlash, muammoni hal qilish va mustaqil qurilma yaratish ko‘nikmalarini rivojlantirish.', 'Развивать у учеников алгоритмическое мышление, умение решать задачи и самостоятельно создавать устройства.', 'To develop students’ algorithmic thinking, problem solving and ability to build devices on their own.'],
    bloklar: [
      { h: ['1-sinf rejasi', 'План для 1 класса', 'Plan for grade 1'], wide: true, months: [[['4 oy', '4 месяца', '4 months'], ['Paper Engineering: qog‘oz muhandisligi', 'Paper Engineering: инженерия из бумаги', 'Paper engineering']], [['5 oy', '5 месяцев', '5 months'], ['LEGO WeDo'] ]] },
      { h: ['Dasturlar', 'Программы', 'Programs'], wide: true, rows: [
        [['1–4-sinflar', '1–4 классы', 'Grades 1–4'], ['Har bir sinf uchun alohida dastur', 'Отдельная программа для каждого класса', 'A separate program for each grade']],
        [['LEGO WeDo'], ['72 ta mavzuli reja', 'План из 72 тем', 'A plan of 72 topics']],
        [['5-sinf va 6-sinf', '5 и 6 классы', 'Grades 5 and 6'], ['Arduino kurslari: har biri 64 ta mavzu, 4 chorak', 'Курсы Arduino: в каждом 64 темы, 4 четверти', 'Arduino courses: 64 topics and 4 school quarters each']],
        [['Yosh o‘quvchilar', 'Младшие ученики', 'Younger students'], ['LEGO WeDo va Znatok mashg‘ulotlari', 'Занятия с LEGO WeDo и «Знаток»', 'LEGO WeDo and Znatok lessons']],
        [['Iqtidorli o‘quvchilar', 'Одарённые ученики', 'Gifted students'], ['Musobaqalarga tayyorlash', 'Подготовка к соревнованиям', 'Preparation for competitions']]] },
      { h: ['Yo‘nalishlar', 'Направления', 'Subjects'], ul: [['LEGO WeDo robototexnikasi', 'Робототехника LEGO WeDo', 'LEGO WeDo robotics'], ['Qog‘oz muhandisligi', 'Инженерия из бумаги', 'Paper engineering'], ['Arduino dasturlash', 'Программирование Arduino', 'Arduino programming']] },
      { h: ['Muhandislik', 'Инженерия', 'Engineering'], ul: [['Elektronika asoslari', 'Основы электроники', 'Electronics fundamentals'], ['Mexanika muhandisligi', 'Инженерная механика', 'Mechanical engineering'], ['Amaliy muhandislik loyihalari', 'Практические инженерные проекты', 'Practical engineering projects']] }
    ]
  },
  printing: {
    stage: 'printing', nom: 'pr_h', qisqa: ['3D chop etish', '3D-печать', '3D printing'], holat: 'st_printing', led: 'work', soha: ['Mexanika muhandisligi va prototiplash', 'Инженерная механика и прототипирование', 'Mechanical engineering and prototyping'], tex: ['Creality Ender 3 V3 SE', 'FDM'], d: 'pr_d',
    maqsad: ['Raqamli modelni real fizik obyektga aylantirish va prototiplash jarayonini o‘rganish.', 'Превращать цифровую модель в реальный предмет и изучать процесс прототипирования.', 'To turn a digital model into a real object and learn the prototyping process.'],
    bloklar: [
      { h: ['Modeldan detalgacha', 'От модели до детали', 'From model to part'], wide: true, flow: [
        { b: ['Raqamli model', 'Цифровая модель', 'Digital model'], s: ['3D fayl', '3D-файл', '3D file'] }, {}, { b: ['Qatlamlarga bo‘lish', 'Нарезка на слои', 'Slicing'], s: ['printer uchun yo‘l', 'путь для принтера', 'the printer’s path'] }, {}, { y: 1, b: ['FDM chop etish', 'FDM-печать', 'FDM printing'], s: ['Ender 3 V3 SE'] }, {}, { b: ['Real detal', 'Реальная деталь', 'Real part'], s: ['sinash va tuzatish', 'проверка и доработка', 'test and refine'] }] },
      { h: ['Nimalar uchun', 'Для чего', 'What it is for'], wide: true, p: ['Mexanik qismlar, robototexnika detallari va prototiplar. Yuqoridagi tishli g‘ildirak jarayonni ko‘rsatish uchun chizilgan 3D model.', 'Механические детали, элементы роботов и прототипы. Шестерня выше нарисована как 3D-модель, чтобы показать процесс.', 'Mechanical parts, robot components and prototypes. The gear above is a 3D model drawn to show the process.'] }
    ]
  }
};
