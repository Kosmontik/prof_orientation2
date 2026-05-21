
CREATE DATABASE IF NOT EXISTS prof_orientation1;
USE prof_orientation1;


CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role ENUM('student', 'company_rep', 'admin') NOT NULL DEFAULT 'student',
    class VARCHAR(10) DEFAULT NULL,
    company_id INT DEFAULT NULL,
    position VARCHAR(100) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE specialties (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image VARCHAR(255) DEFAULT NULL
);


CREATE TABLE colleges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    city VARCHAR(100),
    address VARCHAR(255),
    website VARCHAR(255),
    description TEXT,
    specialty_id INT,
    FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE CASCADE
);


CREATE TABLE companies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    logo VARCHAR(255),
    city VARCHAR(100),
    website VARCHAR(255),
    specialty_id INT,
    FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE CASCADE
);


CREATE TABLE test_questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    level TINYINT NOT NULL,
    text TEXT NOT NULL,
    specialty_id INT DEFAULT NULL,
    FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE CASCADE
);


CREATE TABLE test_options (
    id INT AUTO_INCREMENT PRIMARY KEY,
    question_id INT NOT NULL,
    text VARCHAR(255) NOT NULL,
    weight_specialty_id INT DEFAULT NULL,
    FOREIGN KEY (question_id) REFERENCES test_questions(id) ON DELETE CASCADE,
    FOREIGN KEY (weight_specialty_id) REFERENCES specialties(id) ON DELETE CASCADE
);


CREATE TABLE test_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    specialty_id INT NOT NULL,
    score INT DEFAULT 0,
    date DATE DEFAULT (CURRENT_DATE),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE CASCADE
);


CREATE TABLE chats (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    company_rep_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_rep_id) REFERENCES users(id) ON DELETE CASCADE
);


CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chat_id INT NOT NULL,
    sender_id INT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);


INSERT INTO users (email, password, name, role, class, company_id) VALUES
('admin@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Администратор', 'admin', NULL, NULL),
('student@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Иван Иванов', 'student', '11', NULL),
('rep@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Анна Петрова', 'company_rep', NULL, 1);


INSERT INTO specialties (name, description) VALUES
('Разработка ПО', 'Создание программного обеспечения, веб-сайтов, мобильных приложений.'),
('Маркетинг', 'Изучение рынка, продвижение товаров и услуг, управление брендами.'),
('Графический дизайн', 'Визуальное оформление, создание логотипов, иллюстраций, UI/UX.'),
('Финансы и аудит', 'Управление финансами, бухгалтерия, налоговый учёт.');


INSERT INTO colleges (name, city, website, specialty_id) VALUES
('Колледж информатики и программирования', 'Москва', 'http://college-it.ru', 1),
('Маркетинговый колледж', 'Санкт-Петербург', 'http://markcollege.ru', 2),
('Академия дизайна', 'Екатеринбург', 'http://design-academy.ru', 3),
('Финансовый колледж', 'Москва', 'http://fin-college.ru', 4);


INSERT INTO companies (name, description, city, website, specialty_id) VALUES
('ТехноПром', 'IT-компания, разрабатывает софт', 'Москва', 'http://technoprom.ru', 1),
('МаркетингПро', 'Агентство цифрового маркетинга', 'Санкт-Петербург', 'http://markpro.ru', 2),
('ДизайнСтудия', 'Студия графического дизайна', 'Новосибирск', 'http://designstudio.ru', 3),
('АудитФинанс', 'Аудиторская компания', 'Москва', 'http://auditfin.ru', 4);


INSERT INTO test_questions (level, text) VALUES
(1, 'Что вам больше нравится: решать логические задачи или общаться с людьми?'),
(1, 'Вы предпочитаете работать с числами и данными или с текстами и идеями?'),
(1, 'Какую деятельность вы считаете более привлекательной?'),
(1, 'Что для вас важнее в работе?');

INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(1, 'Решать логические задачи', 1),
(1, 'Общаться с людьми', 2),
(2, 'С числами и данными', 4),
(2, 'С текстами и идеями', 3),
(3, 'Создание нового продукта', 1),
(3, 'Продвижение готового продукта', 2),
(4, 'Высокий доход', 4),
(4, 'Творческая самореализация', 3);


INSERT INTO test_questions (level, text, specialty_id) VALUES
(2, 'Какой язык программирования вы бы хотели изучить?', 1),
(2, 'Что для вас важнее в работе: сложные алгоритмы или удобный интерфейс?', 1);

INSERT INTO test_options (question_id, text) VALUES
(5, 'Python'),
(5, 'JavaScript'),
(6, 'Сложные алгоритмы'),
(6, 'Удобный интерфейс');


INSERT INTO test_questions (level, text, specialty_id) VALUES
(2, 'Какой канал продвижения вам ближе?', 2),
(2, 'Какой навык важнее для маркетолога?', 2);

INSERT INTO test_options (question_id, text) VALUES
(7, 'Социальные сети'),
(7, 'Контекстная реклама'),
(8, 'Аналитика данных'),
(8, 'Креативное мышление');



INSERT INTO test_questions (level, text) VALUES
(1, 'Какая деятельность приносит вам наибольшее удовольствие?'),
(1, 'Какой школьный предмет вам наиболее интересен?'),
(1, 'Как вы предпочитаете решать сложные задачи?'),
(1, 'Что для вас важнее в будущей работе?'),
(1, 'В какой среде вам комфортнее работать?'),
(1, 'Какой результат работы приносит вам наибольшее удовлетворение?');


INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(9, 'Создавать что-то новое своими руками или на компьютере', 1),
(9, 'Анализировать данные и искать закономерности', 4),
(9, 'Общаться с людьми, помогать или убеждать их', 2),
(9, 'Разрабатывать дизайн и визуальные концепции', 3);


INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(10, 'Информатика и математика', 1),
(10, 'Литература, история, обществознание', 2),
(10, 'ИЗО, черчение, МХК', 3),
(10, 'Экономика', 4);


INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(11, 'Искать пошаговое логическое решение, следовать алгоритму', 1),
(11, 'Искать нестандартный подход, экспериментировать', 3),
(11, 'Обсуждать с другими, собирать мнения команды', 2),
(11, 'Изучать аналоги и примеры, чтобы понять лучший путь', 4);


INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(12, 'Стабильность, понятные задачи, чёткий карьерный рост', 4),
(12, 'Возможность проявлять творчество и создавать новое', 3),
(12, 'Общение с людьми, командная работа, социальное взаимодействие', 2),
(12, 'Возможность высокого заработка и финансовой независимости', 1);


INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(13, 'За компьютером, с кодом и данными', 1),
(13, 'В команде с другими людьми', 2),
(13, 'В индивидуальной работе, где можно сосредоточиться', 4),
(13, 'В визуальной среде (графика, макеты, эскизы)', 3);


INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES
(14, 'Работающий программный продукт или решённая техническая задача', 1),
(14, 'Успешный проект, признание коллег и клиентов', 2),
(14, 'Красивый дизайн, визуальный образ, который нравится другим', 3),
(14, 'Точный финансовый анализ, отчёт, проверенная документация', 4);



INSERT INTO test_questions (level, text, specialty_id) VALUES
(2, 'Какой язык программирования вы хотели бы освоить в первую очередь?', 1),
(2, 'Что для вас важнее в работе программиста?', 1),
(2, 'Какая IT-специализация вам ближе всего?', 1);


INSERT INTO test_options (question_id, text) VALUES
(15, 'Python / JavaScript (универсальные)'),
(15, 'C++ / C# (системное программирование и игры)'),
(15, 'Java / Kotlin (мобильная разработка)'),
(15, 'Swift (iOS-разработка)');


INSERT INTO test_options (question_id, text) VALUES
(16, 'Идеально работающий код без багов и сбоев'),
(16, 'Удобство интерфейса и простота для пользователя'),
(16, 'Быстродействие программы и эффективность алгоритмов'),
(16, 'Красивый, поддерживаемый код, который легко читать другим');


INSERT INTO test_options (question_id, text) VALUES
(17, 'Web-разработка (сайты и веб-приложения)'),
(17, 'Мобильная разработка (iOS / Android)'),
(17, 'DevOps (серверы, облака, CI/CD)'),
(17, 'Data Science (анализ данных, машинное обучение)'),
(17, 'Разработка игр (Unity, Unreal Engine)');


INSERT INTO test_questions (level, text, specialty_id) VALUES
(2, 'Какой навык вы считаете самым важным для маркетолога сегодня?', 2),
(2, 'Какая часть маркетинга вас привлекает больше всего?', 2),
(2, 'Вам предложили три гипотезы для рекламной кампании. Как примете решение?', 2);


INSERT INTO test_options (question_id, text) VALUES
(18, 'Аналитика данных и работа с цифрами'),
(18, 'Креативность и умение создавать упаковку продукта'),
(18, 'Знание психологии потребителя'),
(18, 'Умение писать сильные тексты и понимать tone of voice');


INSERT INTO test_options (question_id, text) VALUES
(19, 'Изучать рынок, конкурентов, анализировать спрос'),
(19, 'Создавать стратегию бренда, рассказывать историю продукта'),
(19, 'Общаться с клиентами напрямую, собирать обратную связь'),
(19, 'Работать с цифрами: бюджеты, ROMI, конверсии, сегментация');


INSERT INTO test_options (question_id, text) VALUES
(20, 'Закажу A/B-тест: запущу на малой аудитории и сравню'),
(20, 'Посмотрю, что делают конкуренты, и возьму лучшее'),
(20, 'Положусь на интуицию — какая кажется самой сильной'),
(20, 'Спрошу у фокус-группы или коллег — проведу опрос');


INSERT INTO test_questions (level, text, specialty_id) VALUES
(2, 'Какой тип дизайна вам интереснее всего?', 3),
(2, 'Что вы делаете, когда заказчику не нравится ваш дизайн?', 3),
(2, 'Какой дизайн-инструмент вы хотите освоить?', 3);


INSERT INTO test_options (question_id, text) VALUES
(21, 'Графический дизайн (логотипы, брендбуки, полиграфия)'),
(21, 'UX/UI дизайн (интерфейсы сайтов и приложений)'),
(21, 'Моушн-дизайн (анимация, видео, переходы)'),
(21, '3D-графика (моделирование, визуализация)');


INSERT INTO test_options (question_id, text) VALUES
(22, 'Уточняю, что именно не так, и переделываю'),
(22, 'Объясняю свой выбор, аргументирую примерами'),
(22, 'Забываю и сразу начинаю новую версию'),
(22, 'Беру паузу, возвращаюсь с новым решением позже');


INSERT INTO test_options (question_id, text) VALUES
(23, 'Figma (прототипирование и интерфейсы)'),
(23, 'Adobe Illustrator (векторная графика)'),
(23, 'Adobe Photoshop (обработка изображений)'),
(23, 'Blender / Cinema 4D (3D-графика)');



INSERT INTO test_questions (level, text, specialty_id) VALUES
(2, 'С какими цифрами и документами вам интереснее работать?', 4),
(2, 'Какой навык важнее для финансиста или аудитора?', 4),
(2, 'Какая область финансов вас больше привлекает?', 4);


INSERT INTO test_options (question_id, text) VALUES
(24, 'Бухгалтерские отчёты, проводки, счета-фактуры'),
(24, 'Налоговые декларации, расчёты с бюджетом'),
(24, 'Инвестиционные портфели, анализ доходности'),
(24, 'Управленческая отчётность, KPI, бюджетирование');


INSERT INTO test_options (question_id, text) VALUES
(25, 'Предельная внимательность к деталям'),
(25, 'Умение видеть взаимосвязи в больших массивах данных'),
(25, 'Знание законодательства (налогового, бухгалтерского)'),
(25, 'Аналитическое мышление и умение строить прогнозы');


INSERT INTO test_options (question_id, text) VALUES
(26, 'Бухгалтерский учёт (проводки, счета, регистры)'),
(26, 'Налогообложение и налоговая оптимизация'),
(26, 'Финансовый анализ и инвестиции'),
(26, 'Внутренний или внешний аудит (поиск ошибок)');



INSERT INTO colleges (name, city, website, description, specialty_id) VALUES
('Технический колледж цифровых технологий', 'Москва', 'http://tech-college.ru', 'Современные IT-специальности, программирование, сети', 1),
('Колледж информационных систем', 'Санкт-Петербург', 'http://infosys-college.ru', 'Базы данных, веб-разработка, DevOps', 1),
('Колледж маркетинга и рекламы', 'Казань', 'http://marketingcollege.ru', 'Digital-маркетинг, брендинг, SMM', 2),
('Бизнес-колледж', 'Екатеринбург', 'http://businesscollege.ru', 'Маркетинг, менеджмент, предпринимательство', 2),
('Колледж дизайна и визуальных искусств', 'Новосибирск', 'http://designcollege.ru', 'Графический дизайн, иллюстрация, моушн-дизайн', 3),
('Школа графического дизайна', 'Нижний Новгород', 'http://graphicdesignschool.ru', 'UI/UX, фирменный стиль, типографика', 3),
('Колледж финансов и права', 'Ростов-на-Дону', 'http://finlawcollege.ru', 'Финансы, налоги, бухгалтерия', 4),
('Академия бухгалтерского учёта', 'Самара', 'http://academyaccounting.ru', 'Бухучёт, аудит, 1С:Предприятие', 4);



INSERT INTO companies (name, description, city, website, specialty_id) VALUES
('Soft Solutions', 'Разработка корпоративного ПО, мобильных приложений', 'Москва', 'http://softsolutions.ru', 1),
('GameDev Lab', 'Создание игр для ПК и мобильных устройств', 'Санкт-Петербург', 'http://gamedevlab.ru', 1),
('Digital Wave', 'Агентство интернет-маркетинга, таргетинг, SEO', 'Екатеринбург', 'http://digitalwave.ru', 2),
('BrandMaker', 'Разработка брендов, нейминг, айдентика', 'Новосибирск', 'http://brandmaker.ru', 2),
('ArtCore Studio', 'Дизайн-студия полного цикла: логотипы, упаковка', 'Казань', 'http://artcorestudio.ru', 3),
('UX Lab', 'Проектирование пользовательских интерфейсов', 'Москва', 'http://uxlab.ru', 3),
('FinExpert', 'Финансовый консалтинг, инвестиционный анализ', 'Челябинск', 'http://finexpert.ru', 4),
('AuditPro', 'Аудиторские услуги, налоговое сопровождение', 'Воронеж', 'http://auditpro.ru', 4);




USE prof_orientation1;
INSERT IGNORE INTO users (email, password, name, role, class, company_id) VALUES
('student2@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Мария Сидорова',    'student', '10', NULL),
('student3@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Алексей Козлов',    'student', '11', NULL),
('student4@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Екатерина Новикова','student', '9',  NULL),
('student5@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Дмитрий Волков',   'student', '11', NULL);


INSERT IGNORE INTO users (email, password, name, role, company_id, position, phone) VALUES
('rep2@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'Сергей Громов',  'company_rep', 1, 'Технический директор', '+7 495 111-22-33'),
('rep3@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'Ольга Смирнова', 'company_rep', 2, 'HR-менеджер',          '+7 812 444-55-66');


UPDATE users SET position = 'HR-менеджер', phone = '+7 495 999-00-11'
WHERE email = 'rep@example.com';


INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student@example.com'  AND r.email = 'rep@example.com';

INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student2@example.com' AND r.email = 'rep@example.com';

INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student3@example.com' AND r.email = 'rep@example.com';

INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student4@example.com' AND r.email = 'rep@example.com';

INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student5@example.com' AND r.email = 'rep@example.com';

INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student@example.com'  AND r.email = 'rep2@example.com';

INSERT IGNORE INTO chats (student_id, company_rep_id)
SELECT s.id, r.id FROM users s, users r
WHERE s.email = 'student2@example.com' AND r.email = 'rep3@example.com';


INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Добрый день, Иван! Меня зовут Анна, я HR-менеджер компании ТехноПром. Рада познакомиться! Чем могу помочь?',
    DATE_SUB(NOW(), INTERVAL 5 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Здравствуйте, Анна! Я интересуюсь направлением разработки ПО. Расскажите, пожалуйста, чем занимается ваша компания?',
    DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 10 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'ТехноПром — это IT-компания полного цикла. Мы разрабатываем корпоративное ПО, мобильные приложения и облачные решения. У нас есть программа стажировок для студентов!',
    DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 25 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Звучит интересно! А какие языки программирования вы используете?',
    DATE_SUB(NOW(), INTERVAL 4 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'В основном Python, Java и JavaScript. Также активно используем React и Node.js. После окончания 11 класса можете рассмотреть нашу летнюю стажировку.',
    DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 30 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Спасибо большое! Очень интересно. Как попасть на стажировку?',
    DATE_SUB(NOW(), INTERVAL 3 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Отправьте резюме на hr@technoprom.ru после окончания школы. Мы рассматриваем всех желающих!',
    DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 15 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';


INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Добрый день, Мария! Меня зовут Анна, я HR-менеджер компании ТехноПром. Рада познакомиться! Чем могу помочь?',
    DATE_SUB(NOW(), INTERVAL 3 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Привет! Я проходила тест и мне порекомендовали специальность «Разработка ПО». Хотела узнать подробнее.',
    DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 5 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Прекрасно! Разработка ПО — очень востребованная специальность. В нашей компании работают специалисты разного уровня — от джунов до архитекторов.',
    DATE_SUB(NOW(), INTERVAL 2 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'А есть ли у вас направление для дизайна интерфейсов?',
    DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 20 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Да, у нас есть отдел UI/UX. Если интересно, могу рассказать подробнее об этом направлении.',
    DATE_SUB(NOW(), INTERVAL 1 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Добрый день, Алексей! Меня зовут Анна, HR-менеджер ТехноПром. Рада познакомиться!',
    DATE_SUB(NOW(), INTERVAL 7 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student3@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Здравствуйте! Меня интересует карьера в IT. Есть ли у вас программы для школьников?',
    DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 30 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student3@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Конечно! Мы проводим ежегодную летнюю школу для старшеклассников. Участники изучают основы программирования и получают сертификат.',
    DATE_SUB(NOW(), INTERVAL 6 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student3@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Отлично, а сколько длится летняя школа?',
    DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 1 HOUR
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student3@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    '2 недели в июле, занятия онлайн. В прошлом году 30% участников получили предложения о стажировке.',
    DATE_SUB(NOW(), INTERVAL 5 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student3@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';


INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Добрый день, Екатерина! Меня зовут Анна, HR-менеджер ТехноПром. Чем могу помочь?',
    DATE_SUB(NOW(), INTERVAL 2 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student4@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Добрый день! Хочу узнать о вакансиях после окончания колледжа по специальности «Разработка ПО».',
    DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 15 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student4@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Мы регулярно принимаем выпускников колледжей! Смотрите актуальные вакансии на нашем сайте technoprom.ru/careers',
    DATE_SUB(NOW(), INTERVAL 1 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student4@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';


INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Добрый день, Дмитрий! Меня зовут Анна, HR-менеджер ТехноПром. Рада познакомиться!',
    DATE_SUB(NOW(), INTERVAL 1 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student5@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Здравствуйте, Анна! Интересуюсь разработкой мобильных приложений. Это ваше направление?',
    DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 20 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student5@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Да, у нас есть отдел мобильной разработки (iOS и Android). Будем рады поговорить подробнее!',
    NOW() - INTERVAL 2 HOUR
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student5@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep@example.com';


INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Привет, Иван! Я Сергей, технический директор ТехноПром. Анна сказала, что ты интересуешься бэкенд-разработкой. Хотел пообщаться напрямую.',
    DATE_SUB(NOW(), INTERVAL 2 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep2@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Здравствуйте, Сергей! Да, очень интересуюсь! Особенно Python и работа с базами данных.',
    DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 10 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep2@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Отлично! Python — наш основной язык на бэкенде. Советую параллельно изучить PostgreSQL и основы Docker. С этим набором ты будешь очень конкурентоспособен.',
    DATE_SUB(NOW(), INTERVAL 1 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep2@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Спасибо за совет! А какие проекты вы ведёте?',
    DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 45 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep2@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Сейчас работаем над ERP-системой для крупного ритейлера и CRM для банка. Интересные задачи, много данных.',
    NOW() - INTERVAL 3 HOUR
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep2@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Добрый день, Мария! Меня зовут Ольга, HR-менеджер агентства МаркетингПро. Рада познакомиться!',
    DATE_SUB(NOW(), INTERVAL 4 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep3@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Добрый день! Мне интересен digital-маркетинг. Расскажите о вашей компании?',
    DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 20 MINUTE
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep3@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'МаркетингПро — ведущее диджитал-агентство Санкт-Петербурга. Работаем с SEO, таргетированной рекламой и контент-маркетингом.',
    DATE_SUB(NOW(), INTERVAL 3 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep3@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, s.id,
    'Звучит здорово! Есть ли возможность стажировки?',
    DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 1 HOUR
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep3@example.com';

INSERT INTO messages (chat_id, sender_id, message, created_at)
SELECT c.id, r.id,
    'Да, берём стажёров каждый квартал. Нужны базовые знания соцсетей и желание учиться. Опыт не обязателен!',
    DATE_SUB(NOW(), INTERVAL 2 DAY)
FROM chats c
JOIN users s ON s.id = c.student_id AND s.email = 'student2@example.com'
JOIN users r ON r.id = c.company_rep_id AND r.email = 'rep3@example.com';
