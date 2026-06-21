const API_BASE = '/api';

async function makeRequest(url, options = {}) {
    const fetchOptions = {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    };
    
    let bodyObj = options.body;
    if (options.method === 'PUT' || options.method === 'DELETE') {
        fetchOptions.method = 'POST';
        bodyObj = { ...options.body, _method: options.method };
    }
    
    if (bodyObj !== undefined) {
        fetchOptions.body = JSON.stringify(bodyObj);
    }

    const res = await fetch(API_BASE + url, fetchOptions);
    const text = await res.text();

    if (!text || text.trim() === '') {
        return { success: true };
    }

    try {
        return JSON.parse(text);
    } catch (e) {
        console.error(`Ответ сервера не JSON для ${url}:`, text.substring(0, 300));
        if (!res.ok) {
            throw new Error(`Ошибка сервера ${res.status}: ${res.statusText}`);
        }
        return { success: true };
    }
}

// ХРАНИЛИЩЕ 
const { reactive } = Vue;

const userState = reactive({
    user: null,
    role: 'guest'
});

async function fetchRole() {
    try {
        const data = await makeRequest('/auth.php?action=role');
        userState.role = data.role;
        userState.user = data.user;
        return userState.role;
    } catch {
        userState.role = 'guest';
        userState.user = null;
        return 'guest';
    }
}

async function login(email, password) {
    try {
        const data = await makeRequest('/auth.php?action=login', {
            method: 'POST',
            body: { email, password }
        });
        if (data.success) {
            userState.role = data.role;
            userState.user = data.user;
            return { success: true };
        }
        return { success: false, message: data.message };
    } catch {
        return { success: false, message: 'Ошибка сервера' };
    }
}

async function register(name, email, password, role = 'student') {
    try {
        return await makeRequest('/auth.php?action=register', {
            method: 'POST',
            body: { name, email, password, role }
        });
    } catch {
        return { success: false, message: 'Ошибка сервера' };
    }
}

async function logout() {
    await makeRequest('/auth.php?action=logout', { method: 'POST' });
    userState.role = 'guest';
    userState.user = null;
}
// КОМПОНЕНТЫ
const HomePage = {
    template: `
        <div class="page-card">
            <h2 class="page-title">Добро пожаловать на портал профориентации</h2>
            <p>Пройдите тест и найдите подходящую профессию. Получите рекомендации по учебным заведениям и компаниям.</p>
            <router-link to="/register" class="btn">Начать</router-link>
        </div>
    `
};

const AboutPage = {
    template: `
        <div class="page-card">
            <h2 class="page-title">О проекте</h2>
            <div class="about-content">
                <p>Профориентационный портал создан для помощи школьникам в выборе будущей профессии.</p>
                <h3>Наши цели</h3>
                <ul>
                    <li>Помочь учащимся определить свои интересы и склонности.</li>
                    <li>Предоставить актуальную информацию о специальностях, учебных заведениях и компаниях.</li>
                    <li>Установить прямой контакт между школьниками и представителями компаний.</li>
                </ul>
                <h3>Как это работает</h3>
                <ol>
                    <li>Пройдите поверхностный тест – мы определим ваши предпочтения.</li>
                    <li>На основе результата выберите направление для углублённого теста.</li>
                    <li>Получите персональные рекомендации специальностей, колледжей и компаний.</li>
                    <li>Напишите представителю компании, чтобы узнать больше о профессии.</li>
                </ol>
                <h3>Для кого этот сайт</h3>
                <p>Сайт предназначен для школьников 8–11 классов, их родителей, а также для представителей компаний, заинтересованных в привлечении молодых специалистов.</p>
                <h3>Контакты</h3>
                <p>Email: <a href="mailto:info@proforientation.ru">info@proforientation.ru</a></p>
            </div>
        </div>
    `
};

const LoginPage = {
    data() {
        return { email: '', password: '', error: '' };
    },
    methods: {
        async doLogin() {
            const res = await login(this.email, this.password);
            if (res.success) {
                if (this.$userState.role === 'student') this.$router.push('/dashboard');
                else if (this.$userState.role === 'company_rep') this.$router.push('/rep/dashboard');
                else if (this.$userState.role === 'admin') this.$router.push('/admin');
            } else {
                this.error = res.message;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Вход</h2>
            <form @submit.prevent="doLogin">
                <div class="form-group"><label>Email</label><input type="email" v-model="email" required></div>
                <div class="form-group"><label>Пароль</label><input type="password" v-model="password" required></div>
                <button class="btn" type="submit">Войти</button>
                <p v-if="error" class="error">{{ error }}</p>
            </form>
            <p>Нет аккаунта? <router-link to="/register">Зарегистрируйтесь</router-link></p>
        </div>
    `
};

const RegisterPage = {
    data() {
        return {
            name: '', email: '', password: '', role: 'student',
            agree: false, showPolicyModal: false,
            message: '', messageType: '',
            loading: false,
            errors: { name: '', email: '', password: '', agree: '' }
        };
    },
    methods: {
        validate() {
            this.errors = { name: '', email: '', password: '', agree: '' };
            let valid = true;
            if (!this.name.trim()) {
                this.errors.name = 'Введите имя';
                valid = false;
            }
            if (!this.email.trim()) {
                this.errors.email = 'Введите адрес электронной почты';
                valid = false;
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
                this.errors.email = 'Некорректный адрес электронной почты';
                valid = false;
            }
            if (!this.password) {
                this.errors.password = 'Введите пароль';
                valid = false;
            } else if (this.password.length < 6) {
                this.errors.password = 'Пароль должен содержать не менее 6 символов';
                valid = false;
            }
            if (!this.agree) {
                this.errors.agree = 'Необходимо согласие на обработку персональных данных';
                valid = false;
            }
            return valid;
        },
        async doRegister() {
            this.message = '';
            if (!this.validate()) return;
            this.loading = true;
            try {
                const res = await register(this.name.trim(), this.email.trim(), this.password, this.role);
                if (res.success) {
                    this.message = 'Регистрация успешна! Сейчас вы будете перенаправлены на страницу входа.';
                    this.messageType = 'success';
                    setTimeout(() => this.$router.push('/login'), 2500);
                } else {
                    const msg = (res.message || '').toLowerCase();
                    if (msg.includes('email') || msg.includes('почт') || msg.includes('exist') || msg.includes('занят') || msg.includes('duplicate') || msg.includes('already')) {
                        this.errors.email = 'Этот адрес электронной почты уже занят';
                    } else {
                        this.message = res.message || 'Произошла ошибка при регистрации';
                        this.messageType = 'error';
                    }
                }
            } catch(e) {
                this.message = 'Ошибка соединения с сервером';
                this.messageType = 'error';
            } finally {
                this.loading = false;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Регистрация</h2>
            <form @submit.prevent="doRegister" novalidate>
                <div class="form-group">
                    <label>Имя</label>
                    <input type="text" v-model="name" :class="{ 'input-error': errors.name }" placeholder="Ваше имя">
                    <span v-if="errors.name" class="field-error"><i class="fas fa-exclamation-circle"></i> {{ errors.name }}</span>
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" v-model="email" :class="{ 'input-error': errors.email }" placeholder="example@mail.ru">
                    <span v-if="errors.email" class="field-error"><i class="fas fa-exclamation-circle"></i> {{ errors.email }}</span>
                </div>
                <div class="form-group">
                    <label>Пароль</label>
                    <input type="password" v-model="password" :class="{ 'input-error': errors.password }" placeholder="Минимум 6 символов">
                    <span v-if="errors.password" class="field-error"><i class="fas fa-exclamation-circle"></i> {{ errors.password }}</span>
                </div>
                <div class="form-group">
                    <label>Роль</label>
                    <select v-model="role">
                        <option value="student">Школьник</option>
                        <option value="company_rep">Представитель компании</option>
                    </select>
                </div>
                <div class="form-group form-group--checkbox">
                    <label class="checkbox-label">
                        <input type="checkbox" v-model="agree" :class="{ 'input-error': errors.agree }">
                        <span>Я согласен(а) на <a href="#" @click.prevent="showPolicyModal = true">обработку персональных данных</a></span>
                    </label>
                    <span v-if="errors.agree" class="field-error"><i class="fas fa-exclamation-circle"></i> {{ errors.agree }}</span>
                </div>
                <div v-if="message" :class="['form-message', 'form-message--' + messageType]">
                    <i :class="messageType === 'success' ? 'fas fa-check-circle' : 'fas fa-times-circle'"></i>
                    {{ message }}
                </div>
                <button class="btn" type="submit" :disabled="loading || !agree">
                    <i v-if="loading" class="fas fa-spinner fa-spin"></i>
                    {{ loading ? 'Регистрация...' : 'Зарегистрироваться' }}
                </button>
            </form>
            <p>Уже есть аккаунт? <router-link to="/login">Войдите</router-link></p>

            <div v-if="showPolicyModal" class="modal" @click.self="showPolicyModal = false">
                <div class="modal-content">
                    <h3>Согласие на обработку персональных данных</h3>
                    <p>Регистрируясь на портале, вы подтверждаете своё согласие на обработку оператором персональных данных (имени, адреса электронной почты, а также иных данных, указываемых в профиле и при прохождении тестов) в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных».</p>
                    <p>Цель обработки — предоставление доступа к функциям портала: подбор рекомендаций по профессиям, специальностям и учебным заведениям, организация связи с представителями компаний, а также информирование о результатах тестирования.</p>
                    <p>Персональные данные хранятся и обрабатываются с применением необходимых организационных и технических мер защиты, не передаются третьим лицам, кроме случаев, предусмотренных законодательством РФ.</p>
                    <p>Согласие действует до момента его отзыва. Вы можете отозвать согласие и потребовать удаления своих данных, направив запрос на адрес <a href="mailto:info@proforientation.ru">info@proforientation.ru</a>.</p>
                    <div class="modal-actions">
                        <button class="btn" @click="showPolicyModal = false">Понятно</button>
                    </div>
                </div>
            </div>
        </div>
    `
};

// Компонент окна чата 
const ChatWindow = {
    props: ['chatId', 'otherUserId'],
    data() {
        return { messages: [], newMessage: '', currentUserId: null, interval: null };
    },
    async mounted() {
        this.currentUserId = this.$userState.user?.id;
        await this.loadMessages();
        this.interval = setInterval(this.loadMessages, 5000);
    },
    beforeUnmount() { if (this.interval) clearInterval(this.interval); },
    watch: { chatId() { this.loadMessages(); } },
    methods: {
        async loadMessages() {
            if (!this.chatId) return;
            const msgs = await makeRequest(`/chats.php?action=messages&chat_id=${this.chatId}`);
            this.messages = Array.isArray(msgs) ? msgs : [];
            this.$nextTick(() => {
                if (this.$refs.messagesContainer) {
                    this.$refs.messagesContainer.scrollTop = this.$refs.messagesContainer.scrollHeight;
                }
            });
        },
        async sendMessage() {
            if (!this.newMessage.trim()) return;
            await makeRequest('/chats.php?action=send', {
                method: 'POST',
                body: { chat_id: this.chatId, message: this.newMessage }
            });
            this.newMessage = '';
            await this.loadMessages();
        }
    },
    template: `
        <div class="chat-window">
            <div class="messages" ref="messagesContainer">
                <div v-for="msg in messages" :key="msg.id" :class="['message', msg.sender_id === currentUserId ? 'sent' : 'received']">
                    <strong>{{ msg.sender_name || (msg.sender_id === currentUserId ? 'Вы' : 'Собеседник') }}:</strong>
                    <p>{{ msg.message }}</p>
                    <small>{{ new Date(msg.created_at).toLocaleString() }}</small>
                </div>
            </div>
            <div class="input-area">
                <input type="text" v-model="newMessage" @keyup.enter="sendMessage" placeholder="Введите сообщение...">
                <button @click="sendMessage">Отправить</button>
            </div>
        </div>
    `
};

// Личный кабинет студента
const Dashboard = {
    data() {
        return { stats: { totalTests: 0, recommendations: 0, newMessages: 0 }, lastResult: null };
    },
    async mounted() {
        if (!this.$userState.user) return;
        try {
            const history = await makeRequest('/tests.php?action=history');
            const histArr = Array.isArray(history) ? history : [];
            this.stats.totalTests = histArr.length;
            if (histArr.length) this.lastResult = histArr[0];
            const unique = new Set(histArr.map(r => r.specialty_id));
            this.stats.recommendations = unique.size;
            const chats = await makeRequest('/chats.php?action=list');
            const chatArr = Array.isArray(chats) ? chats : [];
            const dayAgo = new Date(); dayAgo.setDate(dayAgo.getDate() - 1);
            let newCount = 0;
            for (const chat of chatArr) {
                const msgs = await makeRequest(`/chats.php?action=messages&chat_id=${chat.id}`);
                const msgsArr = Array.isArray(msgs) ? msgs : [];
                newCount += msgsArr.filter(m => m.sender_id !== this.$userState.user.id && new Date(m.created_at) > dayAgo).length;
            }
            this.stats.newMessages = newCount;
        } catch(e) { console.error(e); }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Личный кабинет</h2>
            <div v-if="$userState.user">
                <p>Привет, {{ $userState.user.name }}! Рады видеть вас снова.</p>
                <div class="stats-grid">
                    <div class="stat-card"><h3>Пройдено тестов</h3><p class="stat-number">{{ stats.totalTests }}</p></div>
                    <div class="stat-card"><h3>Рекомендовано специальностей</h3><p class="stat-number">{{ stats.recommendations }}</p></div>
                    <div class="stat-card"><h3>Новых сообщений</h3><p class="stat-number">{{ stats.newMessages }}</p></div>
                </div>
                <div v-if="lastResult" class="last-result">
                    <h3>Последний тест</h3>
                    <p><strong>{{ lastResult.specialty_name }}</strong> – {{ lastResult.score }} баллов</p>
                    <p>Дата: {{ new Date(lastResult.date).toLocaleDateString() }}</p>
                    <router-link to="/recommendations" class="btn">Посмотреть рекомендации</router-link>
                </div>
                <div v-else class="no-test">
                    <p>Вы ещё не проходили тест. Пройдите его, чтобы получить рекомендации.</p>
                    <router-link to="/test" class="btn">Пройти тест</router-link>
                </div>
            </div>
            <div v-else>Загрузка...</div>
        </div>
    `
};

const MyTests = {
    data() { return { tests: [] }; },
    async mounted() {
        const res = await makeRequest('/tests.php?action=history');
        this.tests = Array.isArray(res) ? res : [];
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Мои тесты</h2>
            <div v-if="tests.length">
                <div class="table-scroll"><table class="data-table">
                    <thead><tr><th>Дата</th><th>Специальность</th><th>Баллы</th><th>Действия</th></tr></thead>
                    <tbody>
                        <tr v-for="t in tests" :key="t.id">
                            <td>{{ new Date(t.date).toLocaleDateString() }}</td>
                            <td>{{ t.specialty_name }}</td>
                            <td>{{ t.score }}</td>
                            <td><router-link :to="'/recommendations?specialty='+t.specialty_id" class="btn-outline">Подробнее</router-link></td>
                        </tr>
                    </tbody>
                </table></div>
            </div>
            <div v-else><p>Вы ещё не проходили тесты. <router-link to="/test">Пройти тест</router-link></p></div>
        </div>
    `
};

//ТЕСТ
const TestWizard = {
    data() {
        return {
            step: 1,
            level1: [],
            level2: [],
            answers: {},
            recSpecId: null,
            recSpecName: null,
            recScore: null,
            currentIndex: 0,
            totalLevel1: 0,
            totalLevel2: 0,
            showResult: false,
            loading: true
        };
    },
    async mounted() {
        const res = await makeRequest('/tests.php?action=questions&level=1');
        this.level1 = Array.isArray(res) ? res : [];
        this.totalLevel1 = this.level1.length;
        this.loading = false;
    },
    computed: {
        currentQuestion() {
            if (this.step === 1 && this.level1.length) return this.level1[this.currentIndex];
            if (this.step === 2 && this.level2.length) return this.level2[this.currentIndex];
            return null;
        },
        isLastQuestion() {
            if (this.step === 1) return this.currentIndex === this.totalLevel1 - 1;
            if (this.step === 2) return this.currentIndex === this.totalLevel2 - 1;
            return false;
        },
        isFirstQuestion() {
            return this.currentIndex === 0;
        }
    },
    methods: {
        nextQuestion() {
            if (!this.currentQuestion) return;
            if (this.answers[this.currentQuestion.id] === undefined) {
                showToast('Пожалуйста, выберите вариант ответа');
                return;
            }
            if (this.isLastQuestion) {
                if (this.step === 1) this.submitLevel1();
                else this.submitLevel2();
            } else {
                this.currentIndex++;
            }
        },
        prevQuestion() {
            if (!this.isFirstQuestion) this.currentIndex--;
        },
        async submitLevel1() {
            try {
                const res = await makeRequest('/tests.php?action=submit', {
                    method: 'POST',
                    body: { answers: this.answers }
                });
                this.recSpecId = res.specialty_id;

                const spec = await makeRequest(`/specialties.php?id=${this.recSpecId}`);
                this.recSpecName = spec.name;

                const history = await makeRequest('/tests.php?action=history');
                const histArr = Array.isArray(history) ? history : [];
                if (histArr.length) {
                    const found = histArr.find(r => r.specialty_id === this.recSpecId);
                    if (found) this.recScore = found.score;
                }

                const l2 = await makeRequest(`/tests.php?action=questions&level=2&specialty_id=${this.recSpecId}`);
                this.level2 = Array.isArray(l2) ? l2 : [];
                this.totalLevel2 = this.level2.length;
                this.currentIndex = 0;
                this.step = 2;
            } catch(e) {
                console.error(e);
                showToast('Ошибка при отправке ответов. Попробуйте ещё раз.');
            }
        },
        async submitLevel2() {
            try {
                await makeRequest('/tests.php?action=submit_deep', {
                    method: 'POST',
                    body: { answers: this.answers, specialty_id: this.recSpecId }
                });

                const history = await makeRequest('/tests.php?action=history');
                const histArr = Array.isArray(history) ? history : [];
                if (histArr.length) {
                    const last = histArr[0];
                    this.recSpecId = last.specialty_id;
                    this.recSpecName = last.specialty_name;
                    this.recScore = last.score;
                }
                this.showResult = true;
            } catch(e) {
                console.error(e);
                showToast('Ошибка при отправке ответов. Попробуйте ещё раз.');
            }
        },
        goToRecommendations() {
            this.$router.push('/recommendations');
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Профориентационный тест</h2>

            <!-- РЕЗУЛЬТАТ -->
            <div v-if="showResult" class="result-block">
                <h3> Тест пройден!</h3>
                <div class="result-card">
                    <p><strong>Ваша рекомендуемая специальность:</strong></p>
                    <p class="result-specialty">{{ recSpecName }}</p>
                    <p><strong>Набрано баллов:</strong> {{ recScore }}</p>
                    <p>Теперь вы можете перейти к подробным рекомендациям.</p>
                    <button class="btn" @click="goToRecommendations">Перейти к рекомендациям →</button>
                </div>
            </div>

            <!-- ШАГ 1 -->
            <div v-else-if="step === 1 && level1.length">
                <h3>Шаг 1: Поверхностный тест (вопрос {{ currentIndex + 1 }} из {{ totalLevel1 }})</h3>
                <div v-if="currentQuestion" class="question">
                    <p><strong>{{ currentQuestion.text }}</strong></p>
                    <div v-for="opt in currentQuestion.options" :key="opt.id"
                         class="option"
                         :class="{ selected: answers[currentQuestion.id] === opt.id }"
                         @click="answers[currentQuestion.id] = opt.id">
                        <label @click.stop>
                            <input type="radio" :name="'q' + currentQuestion.id" :value="opt.id" v-model="answers[currentQuestion.id]">
                            {{ opt.text }}
                        </label>
                    </div>
                </div>
                <div class="navigation-buttons">
                    <button class="btn-outline" @click="prevQuestion" :disabled="isFirstQuestion">← Назад</button>
                    <button class="btn" @click="nextQuestion">{{ isLastQuestion ? 'Завершить этап' : 'Далее →' }}</button>
                </div>
            </div>

            <!-- ШАГ 2 -->
            <div v-else-if="step === 2 && level2.length">
                <h3>Шаг 2: Углублённый тест по направлению "{{ recSpecName }}" (вопрос {{ currentIndex + 1 }} из {{ totalLevel2 }})</h3>
                <div v-if="currentQuestion" class="question">
                    <p><strong>{{ currentQuestion.text }}</strong></p>
                    <div v-for="opt in currentQuestion.options" :key="opt.id"
                         class="option"
                         :class="{ selected: answers[currentQuestion.id] === opt.id }"
                         @click="answers[currentQuestion.id] = opt.id">
                        <label @click.stop>
                            <input type="radio" :name="'q' + currentQuestion.id" :value="opt.id" v-model="answers[currentQuestion.id]">
                            {{ opt.text }}
                        </label>
                    </div>
                </div>
                <div class="navigation-buttons">
                    <button class="btn-outline" @click="prevQuestion" :disabled="isFirstQuestion">← Назад</button>
                    <button class="btn" @click="nextQuestion">{{ isLastQuestion ? 'Завершить' : 'Далее →' }}</button>
                </div>
            </div>

            <!-- ЗАГРУЗКА -->
            <div v-else>
                <p>Загрузка вопросов...</p>
            </div>
        </div>
    `
};

const Recommendations = {
    data() { return { data: null, contactingId: null }; },
    async mounted() {
        const res = await makeRequest('/tests.php?action=recommendations');
        this.data = res;
    },
    methods: {
        async contact(companyId) {
            this.contactingId = companyId;
            try {
                const res = await makeRequest(`/chats.php?action=find_by_company&company_id=${companyId}`);
                if (res && res.chat_id) {
                    // Переходим на страницу чатов и открываем нужный диалог
                    this.$router.push(`/chats?open=${res.chat_id}`);
                } else {
                    showToast(res.error || 'Не удалось найти представителя компании. Попробуйте позже.');
                }
            } catch(e) {
                console.error(e);
                showToast('Ошибка соединения с сервером');
            } finally {
                this.contactingId = null;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Рекомендации</h2>
            <div v-if="data">
                <h3>{{ data.specialty.name }}</h3>
                <p>{{ data.specialty.description }}</p>
                <h4>Учебные заведения</h4>
                <div class="grid-2">
                    <div v-for="c in data.colleges" :key="c.id" class="company-card">
                        <strong>{{ c.name }}</strong><br>{{ c.city }}<br>
                        <a :href="c.website" target="_blank">Сайт</a>
                    </div>
                </div>
                <h4>Компании</h4>
                <div class="grid-2">
                    <div v-for="c in data.companies" :key="c.id" class="company-card">
                        <strong>{{ c.name }}</strong><br>{{ c.city }}<br>
                        <button class="btn" @click="contact(c.id)" :disabled="contactingId === c.id">
                            {{ contactingId === c.id ? 'Открываем чат...' : '💬 Связаться с компанией' }}
                        </button>
                    </div>
                </div>
            </div>
            <div v-else>Загрузка...</div>
        </div>
    `
};

const Chats = {
    data() { return { chats: [], active: null, loading: true }; },
    async mounted() {
        await this.loadChats();
        // Если пришли с параметром ?open=chatId — открываем нужный диалог
        const openId = parseInt(this.$route.query.open);
        if (openId) {
            const found = this.chats.find(c => c.id === openId);
            if (found) {
                this.active = found;
            } else {
                // Чат только что создан, перезагружаем список
                await this.loadChats();
                const refound = this.chats.find(c => c.id === openId);
                if (refound) this.active = refound;
            }
        } else if (this.chats.length) {
            this.active = this.chats[0];
        }
    },
    methods: {
        async loadChats() {
            this.loading = true;
            try {
                const res = await makeRequest('/chats.php?action=list');
                this.chats = Array.isArray(res) ? res : [];
            } finally {
                this.loading = false;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Сообщения</h2>
            <div v-if="loading" class="chat-loading">Загрузка диалогов...</div>
            <div v-else-if="!chats.length" class="chat-empty">
                <p>У вас пока нет диалогов.</p>
                <p>Пройдите <router-link to="/test">тест</router-link> и нажмите «Связаться с компанией» — чат откроется автоматически.</p>
            </div>
            <div v-else class="chats-layout">
                <div class="chats-list">
                    <div v-for="chat in chats" :key="chat.id"
                         @click="active = chat"
                         :class="['chat-item', { active: active && active.id === chat.id }]">
                        <div class="chat-item-header">
                            <strong>{{ chat.rep_name }}</strong>
                            <span class="chat-company">{{ chat.company_name }}</span>
                        </div>
                        <p class="last-msg">{{ chat.last_message || 'Нет сообщений' }}</p>
                    </div>
                </div>
                <div v-if="active" class="chat-window-container">
                    <div class="chat-header-bar">
                        <strong>{{ active.rep_name }}</strong>
                        <span v-if="active.company_name">· {{ active.company_name }}</span>
                    </div>
                    <ChatWindow :chatId="active.id" :otherUserId="active.company_rep_id" />
                </div>
                <div v-else class="chat-placeholder">Выберите диалог</div>
            </div>
        </div>
    `,
    components: { ChatWindow }
};

// ПРОФИЛЬ УЧЕНИКА
const Profile = {
    data() {
        return {
            editing: false,
            saving: false,
            form: { name: '', email: '', class: '', newPassword: '' },
            original: {}
        };
    },
    mounted() {
        this.loadFromState();
    },
    methods: {
        loadFromState() {
            const u = this.$userState.user;
            if (u) {
                this.form.name = u.name || '';
                this.form.email = u.email || '';
                this.form.class = u.class || '';
                this.form.newPassword = '';
                this.original = { name: this.form.name, email: this.form.email, class: this.form.class };
            }
        },
        edit() { this.editing = true; },
        cancel() {
            this.form.name = this.original.name;
            this.form.email = this.original.email;
            this.form.class = this.original.class;
            this.form.newPassword = '';
            this.editing = false;
        },
        async save() {
            if (!this.form.name || !this.form.email) {
                showToast('Имя и email обязательны');
                return;
            }
            this.saving = true;
            try {
                const update = {
                    name: this.form.name,
                    email: this.form.email,
                    class: this.form.class
                };
                if (this.form.newPassword) update.password = this.form.newPassword;
                const res = await makeRequest('/users.php', { method: 'PUT', body: update });
                
                if (res && res.error) {
                    showToast('Ошибка: ' + res.error);
                } else if (res && res.success) {
                    const fresh = res.user || update;
                    Object.assign(this.$userState.user, fresh);
                    this.loadFromState();
                    this.form.newPassword = '';
                    this.editing = false;
                    showToast('Профиль обновлён');
                } else {
                    showToast((res && (res.message || res.error)) || 'Неизвестная ошибка сервера');
                }
            } catch(e) {
                console.error(e);
                showToast('Ошибка соединения с сервером');
            } finally {
                this.saving = false;
            }
        }
           
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Мой профиль</h2>
            <div v-if="$userState.user" class="profile-form">
                <div class="form-group">
                    <label>Имя *</label>
                    <input v-model="form.name" :disabled="!editing">
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" v-model="form.email" :disabled="!editing">
                </div>
                <div class="form-group">
                    <label>Класс</label>
                    <input v-model="form.class" :disabled="!editing" placeholder="Например, 11">
                </div>
                <div v-if="editing" class="form-group">
                    <label>Новый пароль <small>(оставьте пустым, чтобы не менять)</small></label>
                    <input type="password" v-model="form.newPassword">
                </div>
                <div class="actions">
                    <button v-if="!editing" class="btn" @click="edit">Редактировать</button>
                    <template v-else>
                        <button class="btn" @click="save" :disabled="saving">
                            {{ saving ? 'Сохранение...' : 'Сохранить' }}
                        </button>
                        <button class="btn-outline" @click="cancel" :disabled="saving">Отмена</button>
                    </template>
                </div>
            </div>
            <div v-else>Загрузка...</div>
        </div>
    `
};

// ПРЕДСТАВИТЕЛЬ КОМПАНИИ
const RepDashboard = {
    data() { return { stats: { activeDialogs: 0, newMessages: 0, totalDialogs: 0 }, recent: [] }; },
    async mounted() {
        try {
            const chats = await makeRequest('/chats.php?action=list');
            const chatArr = Array.isArray(chats) ? chats : [];
            this.stats.totalDialogs = chatArr.length;
            const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
            this.stats.activeDialogs = chatArr.filter(c =>
                c.last_message && new Date(c.last_message_created_at || c.created_at) > weekAgo
            ).length;
            const dayAgo = new Date(); dayAgo.setDate(dayAgo.getDate() - 1);
            let newCount = 0;
            const recent = [];
            const currentUserId = this.$userState.user?.id;
            for (const chat of chatArr) {
                const msgs = await makeRequest(`/chats.php?action=messages&chat_id=${chat.id}`);
                const msgsArr = Array.isArray(msgs) ? msgs : [];
                newCount += msgsArr.filter(m =>
                    m.sender_id !== currentUserId && new Date(m.created_at) > dayAgo
                ).length;
                const lastFive = msgsArr.slice(-5).reverse();
                for (const m of lastFive) recent.push({ ...m, student_name: chat.student_name });
            }
            this.stats.newMessages = newCount;
            this.recent = recent.slice(0, 10);
        } catch(e) { console.error(e); }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Панель представителя</h2>
            <div class="stats-grid">
                <div class="stat-card"><h3>Активные диалоги</h3><p class="stat-number">{{ stats.activeDialogs }}</p></div>
                <div class="stat-card"><h3>Новые сообщения</h3><p class="stat-number">{{ stats.newMessages }}</p></div>
                <div class="stat-card"><h3>Всего диалогов</h3><p class="stat-number">{{ stats.totalDialogs }}</p></div>
            </div>
            <div>
                <h3>Последние сообщения</h3>
                <div v-for="m in recent" :key="m.id" class="message-preview">
                    <strong>{{ m.student_name }}</strong>: {{ m.message }}
                    <small>{{ new Date(m.created_at).toLocaleString() }}</small>
                </div>
                <p v-if="!recent.length">Нет новых сообщений</p>
            </div>
        </div>
    `
};

const RepChats = {
    data() { return { chats: [], active: null, loading: true }; },
    async mounted() {
        await this.loadChats();
        if (this.chats.length) this.active = this.chats[0];
    },
    methods: {
        async loadChats() {
            this.loading = true;
            try {
                const res = await makeRequest('/chats.php?action=list');
                this.chats = Array.isArray(res) ? res : [];
            } finally {
                this.loading = false;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Диалоги со школьниками</h2>
            <div v-if="loading" class="chat-loading">Загрузка диалогов...</div>
            <div v-else-if="!chats.length" class="chat-empty">
                <p>Нет активных диалогов.</p>
                <p>Диалоги появятся, когда школьники будут нажимать «Связаться с компанией» после прохождения теста.</p>
            </div>
            <div v-else class="chats-layout">
                <div class="chats-list">
                    <div v-for="chat in chats" :key="chat.id"
                         @click="active = chat"
                         :class="['chat-item', { active: active && active.id === chat.id }]">
                        <div class="chat-item-header">
                            <strong>{{ chat.student_name }}</strong>
                            <span v-if="chat.student_class" class="chat-class">{{ chat.student_class }} кл.</span>
                        </div>
                        <p class="last-msg">{{ chat.last_message || 'Нет сообщений' }}</p>
                    </div>
                </div>
                <div v-if="active" class="chat-window-container">
                    <div class="chat-header-bar">
                        <strong>{{ active.student_name }}</strong>
                        <span v-if="active.student_class">· {{ active.student_class }} класс</span>
                    </div>
                    <ChatWindow :chatId="active.id" :otherUserId="active.student_id" />
                </div>
                <div v-else class="chat-placeholder">Выберите диалог, чтобы начать общение</div>
            </div>
        </div>
    `,
    components: { ChatWindow }
};

// ПРОФИЛЬ ПРЕДСТАВИТЕЛЯ
const RepProfile = {
    data() {
        return {
            editing: false,
            saving: false,
            form: { name: '', email: '', position: '', phone: '', newPassword: '' },
            original: {}
        };
    },
    mounted() {
        this.loadFromState();
    },
    methods: {
        loadFromState() {
            const u = this.$userState.user;
            if (u) {
                this.form.name = u.name || '';
                this.form.email = u.email || '';
                this.form.position = u.position || '';
                this.form.phone = u.phone || '';
                this.form.newPassword = '';
                this.original = {
                    name: this.form.name,
                    email: this.form.email,
                    position: this.form.position,
                    phone: this.form.phone
                };
            }
        },
        edit() { this.editing = true; },
        cancel() {
            this.form.name = this.original.name;
            this.form.email = this.original.email;
            this.form.position = this.original.position;
            this.form.phone = this.original.phone;
            this.form.newPassword = '';
            this.editing = false;
        },
        onPhoneInput(e) {
            let v = e.target.value.replace(/\D/g, '');
            if (v.startsWith('8')) v = '7' + v.slice(1);
            if (v.startsWith('7')) {
                let m = v.match(/^(\d)(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})$/);
                if (m) {
                    let out = '+' + m[1];
                    if (m[2]) out += ' (' + m[2];
                    if (m[2].length === 3) out += ') ';
                    if (m[3]) out += m[3];
                    if (m[3].length === 3) out += '-';
                    if (m[4]) out += m[4];
                    if (m[4].length === 2) out += '-';
                    if (m[5]) out += m[5];
                    this.form.phone = out;
                    e.target.value = out;
                    return;
                }
            }
            this.form.phone = e.target.value;
        },
        onPositionInput(e) {
            // Только буквы (рус/лат), цифры, пробел, дефис, точка, запятая
            let v = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ0-9 \-.,()]/g, '');
            this.form.position = v;
            e.target.value = v;
        },
        async save() {
            if (!this.form.name || !this.form.email) {
                showToast('Имя и email обязательны');
                return;
            }
            // Валидация телефона (если заполнен)
            if (this.form.phone) {
                const phoneDigits = this.form.phone.replace(/\D/g, '');
                if (phoneDigits.length !== 11) {
                    showToast('Введите корректный номер телефона (+7 (XXX) XXX-XX-XX)');
                    return;
                }
            }
            this.saving = true;
            try {
                const update = {
                    name: this.form.name,
                    email: this.form.email,
                    position: this.form.position,
                    phone: this.form.phone
                };
                if (this.form.newPassword) update.password = this.form.newPassword;

                const res = await makeRequest('/users.php', { method: 'PUT', body: update });
                
                if (res && res.error) {
                    showToast('Ошибка: ' + res.error);
                } else if (res && res.success) {
                    const fresh = res.user || update;
                    Object.assign(this.$userState.user, fresh);
                    this.loadFromState();
                    this.form.newPassword = '';
                    this.editing = false;
                    showToast('Профиль обновлён');
                } else {
                    showToast((res && (res.message || res.error)) || 'Неизвестная ошибка сервера');
                }
            } catch(e) {
                console.error(e);
                showToast('Ошибка соединения с сервером');
            } finally {
                this.saving = false;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Профиль представителя</h2>
            <div v-if="$userState.user" class="profile-form">
                <div class="form-group">
                    <label>Имя *</label>
                    <input v-model="form.name" :disabled="!editing">
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" v-model="form.email" :disabled="!editing">
                </div>
                <div class="form-group">
                    <label>Должность</label>
                    <input :value="form.position" @input="onPositionInput" :disabled="!editing" placeholder="Например, HR-менеджер" maxlength="80">
                </div>
                <div class="form-group">
                    <label>Телефон</label>
                    <input :value="form.phone" @input="onPhoneInput" :disabled="!editing" placeholder="+7 (___) ___-__-__" maxlength="18" type="tel">
                </div>
                <div v-if="editing" class="form-group">
                    <label>Новый пароль <small>(оставьте пустым, чтобы не менять)</small></label>
                    <input type="password" v-model="form.newPassword">
                </div>
                <div class="actions">
                    <button v-if="!editing" class="btn" @click="edit">Редактировать</button>
                    <template v-else>
                        <button class="btn" @click="save" :disabled="saving">
                            {{ saving ? 'Сохранение...' : 'Сохранить' }}
                        </button>
                        <button class="btn-outline" @click="cancel" :disabled="saving">Отмена</button>
                    </template>
                </div>
            </div>
            <div v-else>Загрузка...</div>
        </div>
    `
};

const RepCompany = {
    data() { return { company: null, specialties: [], editing: false, original: null, saving: false }; },
    async mounted() {
        const companyId = this.$userState.user?.company_id;
        if (!companyId) return;
        const c = await makeRequest(`/companies.php?id=${companyId}`);
        this.company = c;
        this.original = JSON.parse(JSON.stringify(c));
        const specs = await makeRequest('/specialties.php');
        this.specialties = Array.isArray(specs) ? specs : [];
    },
    methods: {
        edit() { this.editing = true; },
        cancel() {
            this.company = JSON.parse(JSON.stringify(this.original));
            this.editing = false;
        },
        async save() {
            this.saving = true;
            try {
                const res = await makeRequest('/companies.php', { method: 'PUT', body: { ...this.company } });
                if (res && res.success === false) {
                    showToast(res.message || 'Ошибка сохранения');
                } else {
                    this.original = JSON.parse(JSON.stringify(this.company));
                    this.editing = false;
                    showToast('Информация о компании обновлена');
                }
            } catch(e) {
                console.error(e);
                showToast('Ошибка соединения с сервером');
            } finally {
                this.saving = false;
            }
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Информация о компании</h2>
            <div v-if="company" class="company-form">
                <div class="form-group"><label>Название *</label><input v-model="company.name" :disabled="!editing"></div>
                <div class="form-group"><label>Описание</label><textarea v-model="company.description" rows="3" :disabled="!editing"></textarea></div>
                <div class="form-group"><label>Город</label><input v-model="company.city" :disabled="!editing"></div>
                <div class="form-group"><label>Веб-сайт</label><input v-model="company.website" :disabled="!editing"></div>
                <div class="form-group"><label>Логотип (URL)</label><input v-model="company.logo" :disabled="!editing"></div>
                <div class="form-group">
                    <label>Специальность</label>
                    <select v-model="company.specialty_id" :disabled="!editing">
                        <option :value="null">— Не выбрано —</option>
                        <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                    </select>
                </div>
                <div class="actions">
                    <button v-if="!editing" class="btn" @click="edit">Редактировать</button>
                    <template v-else>
                        <button class="btn" @click="save" :disabled="saving">
                            {{ saving ? 'Сохранение...' : 'Сохранить' }}
                        </button>
                        <button class="btn-outline" @click="cancel" :disabled="saving">Отмена</button>
                    </template>
                </div>
            </div>
            <div v-else>
                <p v-if="!$userState.user?.company_id">У вашего аккаунта не привязана компания. Обратитесь к администратору.</p>
                <p v-else>Загрузка...</p>
            </div>
        </div>
    `
};

// АДМИНИСТРАТОР: ДАШБОРД
const AdminDashboard = {
    data() { return { stats: { users: 0, specialties: 0, companies: 0, colleges: 0 } }; },
    async mounted() {
        try {
            const users = await makeRequest('/admin/usersAdmin.php');
            this.stats.users = Array.isArray(users) ? users.length : 0;
            const specs = await makeRequest('/admin/specialtiesAdmin.php');
            this.stats.specialties = Array.isArray(specs) ? specs.length : 0;
            const comps = await makeRequest('/admin/companiesAdmin.php');
            this.stats.companies = Array.isArray(comps) ? comps.length : 0;
            const colls = await makeRequest('/admin/collegesAdmin.php');
            this.stats.colleges = Array.isArray(colls) ? colls.length : 0;
        } catch(e) { console.error(e); }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Дашборд администратора</h2>
            <div class="stats-grid">
                <div class="stat-card"><h3>Пользователи</h3><p class="stat-number">{{ stats.users }}</p></div>
                <div class="stat-card"><h3>Специальности</h3><p class="stat-number">{{ stats.specialties }}</p></div>
                <div class="stat-card"><h3>Компании</h3><p class="stat-number">{{ stats.companies }}</p></div>
                <div class="stat-card"><h3>Колледжи</h3><p class="stat-number">{{ stats.colleges }}</p></div>
            </div>
        </div>
    `
};

// АДМИНИСТРАТОР: ПОЛЬЗОВАТЕЛИ
const AdminUsers = {
    data() {
        return {
            users: [],
            companies: [],
            modal: false,
            editId: null,
            search: '',
            filterRole: '',
            form: { name: '', email: '', password: '', role: 'student', class: '', company_id: null }
        };
    },
    async mounted() {
        const comps = await makeRequest('/admin/companiesAdmin.php');
        this.companies = Array.isArray(comps) ? comps : [];
        await this.loadUsers();
    },
    computed: {
        filtered() {
            const q = this.search.toLowerCase();
            return this.users.filter(u => {
                const matchSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
                const matchRole = !this.filterRole || u.role === this.filterRole;
                return matchSearch && matchRole;
            });
        }
    },
    methods: {
        async loadUsers() {
            const data = await makeRequest('/admin/usersAdmin.php');
            const arr = Array.isArray(data) ? data : [];
            const compMap = Object.fromEntries(this.companies.map(c => [c.id, c.name]));
            this.users = arr.map(u => ({
                ...u,
                company_name: u.company_id ? compMap[u.company_id] || '—' : '—'
            }));
        },
        openModal(user = null) {
            if (user) {
                this.editId = user.id;
                this.form = { name: user.name, email: user.email, password: '', role: user.role, class: user.class || '', company_id: user.company_id || null };
            } else {
                this.editId = null;
                this.form = { name: '', email: '', password: '', role: 'student', class: '', company_id: null };
            }
            this.modal = true;
        },
        closeModal() { this.modal = false; },
        async save() {
            if (!this.form.name || !this.form.email) { showToast('Имя и email обязательны'); return; }
            if (!this.editId && !this.form.password) { showToast('Пароль обязателен для нового пользователя'); return; }
            try {
                if (this.editId) {
                    await makeRequest('/admin/usersAdmin.php', { method: 'PUT', body: { ...this.form, id: this.editId } });
                } else {
                    await makeRequest('/admin/usersAdmin.php', { method: 'POST', body: this.form });
                }
                this.closeModal();
                await this.loadUsers();
            } catch(e) { console.error(e); showToast('Ошибка сохранения'); }
        },
        async deleteUser(id) {
            if (!await showConfirm('Удалить пользователя?')) return;
            await makeRequest('/admin/usersAdmin.php', { method: 'DELETE', body: { id } });
            await this.loadUsers();
        },
        roleLabel(role) {
            return { student: 'Школьник', company_rep: 'Представитель', admin: 'Администратор' }[role] || role;
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Управление пользователями</h2>
            <div class="admin-toolbar">
                <div class="search-wrap">
                    <i class="fas fa-search"></i>
                    <input class="search-input" v-model="search" placeholder="Поиск по имени или email...">
                </div>
                <div class="filter-group">
                    <i class="fas fa-user-tag"></i>
                    <label>Роль:</label>
                    <select v-model="filterRole">
                        <option value="">Все</option>
                        <option value="student">Школьники</option>
                        <option value="company_rep">Представители</option>
                        <option value="admin">Администраторы</option>
                    </select>
                </div>
                <div class="toolbar-divider"></div>
                <button class="btn" @click="openModal()"><i class="fas fa-plus"></i> Добавить</button>
                <span class="results-count">Найдено: <strong>{{ filtered.length }}</strong></span>
            </div>
            <div class="table-scroll"><table class="data-table">
                <thead><tr><th>ID</th><th>Имя</th><th>Email</th><th>Роль</th><th>Класс / Компания</th><th>Действия</th></tr></thead>
                <tbody>
                    <tr v-for="u in filtered" :key="u.id">
                        <td>{{ u.id }}</td><td>{{ u.name }}</td><td>{{ u.email }}</td>
                        <td>{{ roleLabel(u.role) }}</td>
                        <td>
                            <span v-if="u.role === 'student'">{{ u.class || '—' }}</span>
                            <span v-else-if="u.role === 'company_rep'">{{ u.company_name }}</span>
                            <span v-else>—</span>
                        </td>
                        <td>
                            <button class="btn-outline" @click="openModal(u)">Ред</button>
                            <button class="btn-outline" @click="deleteUser(u.id)">Уд</button>
                        </td>
                    </tr>
                    <tr v-if="!filtered.length"><td colspan="6" style="text-align:center;color:#9ab0bc;padding:2rem">Ничего не найдено</td></tr>
                </tbody>
            </table></div>
            <div v-if="modal" class="modal" @click.self="closeModal">
                <div class="modal-content">
                    <h3>{{ editId ? 'Редактировать' : 'Добавить' }} пользователя</h3>
                    <div class="form-group"><label>Имя *</label><input v-model="form.name"></div>
                    <div class="form-group"><label>Email *</label><input type="email" v-model="form.email"></div>
                    <div class="form-group">
                        <label>Пароль {{ editId ? '(оставьте пустым, чтобы не менять)' : '*' }}</label>
                        <input type="password" v-model="form.password">
                    </div>
                    <div class="form-group">
                        <label>Роль</label>
                        <select v-model="form.role">
                            <option value="student">Школьник</option>
                            <option value="company_rep">Представитель компании</option>
                            <option value="admin">Администратор</option>
                        </select>
                    </div>
                    <div v-if="form.role === 'student'" class="form-group">
                        <label>Класс</label><input v-model="form.class" placeholder="11">
                    </div>
                    <div v-if="form.role === 'company_rep'" class="form-group">
                        <label>Компания</label>
                        <select v-model="form.company_id">
                            <option :value="null">— Выберите —</option>
                            <option v-for="c in companies" :key="c.id" :value="c.id">{{ c.name }}</option>
                        </select>
                    </div>
                    <div class="modal-actions">
                        <button class="btn" @click="save">Сохранить</button>
                        <button class="btn-outline" @click="closeModal">Отмена</button>
                    </div>
                </div>
            </div>
        </div>
    `
};

// АДМИНИСТРАТОР: СПЕЦИАЛЬНОСТИ
const AdminSpecialties = {
    data() { return { items: [], search: '', modal: false, editId: null, form: { name: '', description: '', image: '' } }; },
    async mounted() { await this.load(); },
    computed: {
        filtered() {
            const q = this.search.toLowerCase();
            return !q ? this.items : this.items.filter(s => s.name.toLowerCase().includes(q) || (s.description||'').toLowerCase().includes(q));
        }
    },
    methods: {
        async load() {
            const res = await makeRequest('/admin/specialtiesAdmin.php');
            this.items = Array.isArray(res) ? res : [];
        },
        openModal(item = null) {
            if (item) { this.editId = item.id; this.form = { name: item.name, description: item.description || '', image: item.image || '' }; }
            else { this.editId = null; this.form = { name: '', description: '', image: '' }; }
            this.modal = true;
        },
        closeModal() { this.modal = false; },
        async save() {
            if (!this.form.name) { showToast('Название обязательно'); return; }
            try {
                if (this.editId) {
                    await makeRequest('/admin/specialtiesAdmin.php', { method: 'PUT', body: { ...this.form, id: this.editId } });
                } else {
                    await makeRequest('/admin/specialtiesAdmin.php', { method: 'POST', body: this.form });
                }
                this.closeModal();
                await this.load();
            } catch(e) { console.error(e); showToast('Ошибка сохранения'); }
        },
        async deleteItem(id) {
            if (!await showConfirm('Удалить специальность? Будут удалены все связанные вопросы, колледжи, компании.')) return;
            await makeRequest('/admin/specialtiesAdmin.php', { method: 'DELETE', body: { id } });
            await this.load();
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Специальности</h2>
            <div class="admin-toolbar">
                <div class="search-wrap">
                    <i class="fas fa-search"></i>
                    <input class="search-input" v-model="search" placeholder="Поиск по названию или описанию...">
                </div>
                <div class="toolbar-divider"></div>
                <button class="btn" @click="openModal()"><i class="fas fa-plus"></i> Добавить</button>
                <span class="results-count">Найдено: <strong>{{ filtered.length }}</strong></span>
            </div>
            <div class="table-scroll"><table class="data-table">
                <thead><tr><th>ID</th><th>Название</th><th>Описание</th><th>Действия</th></tr></thead>
                <tbody>
                    <tr v-for="s in filtered" :key="s.id">
                        <td>{{ s.id }}</td><td>{{ s.name }}</td><td>{{ s.description }}</td>
                        <td>
                            <button class="btn-outline" @click="openModal(s)">Ред</button>
                            <button class="btn-outline" @click="deleteItem(s.id)">Уд</button>
                        </td>
                    </tr>
                    <tr v-if="!filtered.length"><td colspan="4" style="text-align:center;color:#9ab0bc;padding:2rem">Ничего не найдено</td></tr>
                </tbody>
            </table></div>
            <div v-if="modal" class="modal" @click.self="closeModal">
                <div class="modal-content">
                    <h3>{{ editId ? 'Редактировать' : 'Добавить' }} специальность</h3>
                    <div class="form-group"><label>Название *</label><input v-model="form.name"></div>
                    <div class="form-group"><label>Описание</label><textarea v-model="form.description" rows="3"></textarea></div>
                    <div class="form-group"><label>Изображение (URL)</label><input v-model="form.image"></div>
                    <div class="modal-actions">
                        <button class="btn" @click="save">Сохранить</button>
                        <button class="btn-outline" @click="closeModal">Отмена</button>
                    </div>
                </div>
            </div>
        </div>
    `
};

// АДМИНИСТРАТОР: КОЛЛЕДЖИ
const AdminColleges = {
    data() {
        return {
            items: [], specialties: [], modal: false, editId: null,
            search: '', filterSpecialty: '',
            form: { name: '', city: '', address: '', website: '', description: '', specialty_id: null }
        };
    },
    async mounted() {
        await this.load();
        const specs = await makeRequest('/admin/specialtiesAdmin.php');
        this.specialties = Array.isArray(specs) ? specs : [];
    },
    computed: {
        filtered() {
            const q = this.search.toLowerCase();
            return this.items.filter(c => {
                const matchSearch = !q || c.name.toLowerCase().includes(q) || (c.city||'').toLowerCase().includes(q);
                const matchSpec = !this.filterSpecialty || String(c.specialty_id) === String(this.filterSpecialty);
                return matchSearch && matchSpec;
            });
        }
    },
    methods: {
        async load() {
            const res = await makeRequest('/admin/collegesAdmin.php');
            this.items = Array.isArray(res) ? res : [];
        },
        openModal(item = null) {
            if (item) { this.editId = item.id; this.form = { ...item }; }
            else { this.editId = null; this.form = { name: '', city: '', address: '', website: '', description: '', specialty_id: null }; }
            this.modal = true;
        },
        closeModal() { this.modal = false; },
        async save() {
            if (!this.form.name) { showToast('Название обязательно'); return; }
            try {
                if (this.editId) {
                    await makeRequest('/admin/collegesAdmin.php', { method: 'PUT', body: { ...this.form, id: this.editId } });
                } else {
                    await makeRequest('/admin/collegesAdmin.php', { method: 'POST', body: this.form });
                }
                this.closeModal();
                await this.load();
            } catch(e) { console.error(e); showToast('Ошибка сохранения'); }
        },
        async deleteItem(id) {
            if (!await showConfirm('Удалить колледж?')) return;
            await makeRequest('/admin/collegesAdmin.php', { method: 'DELETE', body: { id } });
            await this.load();
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Учебные заведения</h2>
            <div class="admin-toolbar">
                <div class="search-wrap">
                    <i class="fas fa-search"></i>
                    <input class="search-input" v-model="search" placeholder="Поиск по названию или городу...">
                </div>
                <div class="filter-group">
                    <i class="fas fa-tags"></i>
                    <label>Специальность:</label>
                    <select v-model="filterSpecialty">
                        <option value="">Все</option>
                        <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                    </select>
                </div>
                <div class="toolbar-divider"></div>
                <button class="btn" @click="openModal()"><i class="fas fa-plus"></i> Добавить</button>
                <span class="results-count">Найдено: <strong>{{ filtered.length }}</strong></span>
            </div>
            <div class="table-scroll"><table class="data-table">
                <thead><tr><th>ID</th><th>Название</th><th>Город</th><th>Специальность</th><th>Действия</th></tr></thead>
                <tbody>
                    <tr v-for="c in filtered" :key="c.id">
                        <td>{{ c.id }}</td><td>{{ c.name }}</td><td>{{ c.city }}</td>
                        <td>{{ c.specialty_name || '—' }}</td>
                        <td>
                            <button class="btn-outline" @click="openModal(c)">Ред</button>
                            <button class="btn-outline" @click="deleteItem(c.id)">Уд</button>
                        </td>
                    </tr>
                    <tr v-if="!filtered.length"><td colspan="5" style="text-align:center;color:#9ab0bc;padding:2rem">Ничего не найдено</td></tr>
                </tbody>
            </table></div>
            <div v-if="modal" class="modal" @click.self="closeModal">
                <div class="modal-content">
                    <h3>{{ editId ? 'Редактировать колледж' : 'Добавить колледж' }}</h3>
                    <div class="form-group"><label>Название *</label><input v-model="form.name"></div>
                    <div class="form-group"><label>Город</label><input v-model="form.city"></div>
                    <div class="form-group"><label>Адрес</label><input v-model="form.address"></div>
                    <div class="form-group"><label>Веб-сайт</label><input v-model="form.website"></div>
                    <div class="form-group"><label>Описание</label><textarea v-model="form.description" rows="3"></textarea></div>
                    <div class="form-group">
                        <label>Специальность</label>
                        <select v-model="form.specialty_id">
                            <option :value="null">— Выберите —</option>
                            <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                        </select>
                    </div>
                    <div class="modal-actions">
                        <button class="btn" @click="save">Сохранить</button>
                        <button class="btn-outline" @click="closeModal">Отмена</button>
                    </div>
                </div>
            </div>
        </div>
    `
};

// АДМИНИСТРАТОР: КОМПАНИИ
const AdminCompanies = {
    data() {
        return {
            items: [], specialties: [], modal: false, editId: null,
            search: '', filterSpecialty: '',
            form: { name: '', description: '', logo: '', city: '', website: '', specialty_id: null }
        };
    },
    async mounted() {
        await this.load();
        const specs = await makeRequest('/admin/specialtiesAdmin.php');
        this.specialties = Array.isArray(specs) ? specs : [];
    },
    computed: {
        filtered() {
            const q = this.search.toLowerCase();
            return this.items.filter(c => {
                const matchSearch = !q || c.name.toLowerCase().includes(q) || (c.city||'').toLowerCase().includes(q);
                const matchSpec = !this.filterSpecialty || String(c.specialty_id) === String(this.filterSpecialty);
                return matchSearch && matchSpec;
            });
        }
    },
    methods: {
        async load() {
            const res = await makeRequest('/admin/companiesAdmin.php');
            this.items = Array.isArray(res) ? res : [];
        },
        openModal(item = null) {
            if (item) { this.editId = item.id; this.form = { ...item }; }
            else { this.editId = null; this.form = { name: '', description: '', logo: '', city: '', website: '', specialty_id: null }; }
            this.modal = true;
        },
        closeModal() { this.modal = false; },
        async save() {
            if (!this.form.name) { showToast('Название обязательно'); return; }
            try {
                if (this.editId) {
                    await makeRequest('/admin/companiesAdmin.php', { method: 'PUT', body: { ...this.form, id: this.editId } });
                } else {
                    await makeRequest('/admin/companiesAdmin.php', { method: 'POST', body: this.form });
                }
                this.closeModal();
                await this.load();
            } catch(e) { console.error(e); showToast('Ошибка сохранения'); }
        },
        async deleteItem(id) {
            if (!await showConfirm('Удалить компанию?')) return;
            await makeRequest('/admin/companiesAdmin.php', { method: 'DELETE', body: { id } });
            await this.load();
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Компании</h2>
            <div class="admin-toolbar">
                <div class="search-wrap">
                    <i class="fas fa-search"></i>
                    <input class="search-input" v-model="search" placeholder="Поиск по названию или городу...">
                </div>
                <div class="filter-group">
                    <i class="fas fa-tags"></i>
                    <label>Специальность:</label>
                    <select v-model="filterSpecialty">
                        <option value="">Все</option>
                        <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                    </select>
                </div>
                <div class="toolbar-divider"></div>
                <button class="btn" @click="openModal()"><i class="fas fa-plus"></i> Добавить</button>
                <span class="results-count">Найдено: <strong>{{ filtered.length }}</strong></span>
            </div>
            <div class="table-scroll"><table class="data-table">
                <thead><tr><th>ID</th><th>Название</th><th>Город</th><th>Специальность</th><th>Действия</th></tr></thead>
                <tbody>
                    <tr v-for="c in filtered" :key="c.id">
                        <td>{{ c.id }}</td><td>{{ c.name }}</td><td>{{ c.city }}</td>
                        <td>{{ c.specialty_name || '—' }}</td>
                        <td>
                            <button class="btn-outline" @click="openModal(c)">Ред</button>
                            <button class="btn-outline" @click="deleteItem(c.id)">Уд</button>
                        </td>
                    </tr>
                    <tr v-if="!filtered.length"><td colspan="5" style="text-align:center;color:#9ab0bc;padding:2rem">Ничего не найдено</td></tr>
                </tbody>
            </table></div>
            <div v-if="modal" class="modal" @click.self="closeModal">
                <div class="modal-content">
                    <h3>{{ editId ? 'Редактировать' : 'Добавить' }} компанию</h3>
                    <div class="form-group"><label>Название *</label><input v-model="form.name"></div>
                    <div class="form-group"><label>Описание</label><textarea v-model="form.description" rows="3"></textarea></div>
                    <div class="form-group"><label>Логотип (URL)</label><input v-model="form.logo"></div>
                    <div class="form-group"><label>Город</label><input v-model="form.city"></div>
                    <div class="form-group"><label>Веб-сайт</label><input v-model="form.website"></div>
                    <div class="form-group">
                        <label>Специальность</label>
                        <select v-model="form.specialty_id">
                            <option :value="null">— Выберите —</option>
                            <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                        </select>
                    </div>
                    <div class="modal-actions">
                        <button class="btn" @click="save">Сохранить</button>
                        <button class="btn-outline" @click="closeModal">Отмена</button>
                    </div>
                </div>
            </div>
        </div>
    `
};

// АДМИНИСТРАТОР: ТЕСТЫ
const AdminTests = {
    data() {
        return {
            questions: [],
            specialties: [],
            filterLevel: '',
            filterSpecialty: '',
            modal: false,
            editId: null,
            form: { level: 1, text: '', specialty_id: null, options: [{ text: '', weight_specialty_id: null }] }
        };
    },
    async mounted() {
        await this.load();
        const specs = await makeRequest('/admin/specialtiesAdmin.php');
        this.specialties = Array.isArray(specs) ? specs : [];
    },
    watch: {
        filterLevel() { this.load(); },
        filterSpecialty() { this.load(); }
    },
    methods: {
        async load() {
            let url = '/admin/testsAdmin.php?action=questions';
            if (this.filterLevel) url += `&level=${this.filterLevel}`;
            if (this.filterSpecialty) url += `&specialty_id=${this.filterSpecialty}`;
            const res = await makeRequest(url);
            this.questions = Array.isArray(res) ? res : [];
        },
        openModal(q = null) {
            if (q) {
                this.editId = q.id;
                this.form = {
                    level: q.level,
                    text: q.text,
                    specialty_id: q.specialty_id,
                    options: q.options ? q.options.map(opt => ({ ...opt })) : [{ text: '', weight_specialty_id: null }]
                };
            } else {
                this.editId = null;
                this.form = { level: 1, text: '', specialty_id: null, options: [{ text: '', weight_specialty_id: null }] };
            }
            this.modal = true;
        },
        closeModal() { this.modal = false; },
        addOption() { this.form.options.push({ text: '', weight_specialty_id: null }); },
        removeOption(idx) { this.form.options.splice(idx, 1); },
        async save() {
            if (!this.form.text) { showToast('Введите текст вопроса'); return; }
            if (!this.form.options.length || this.form.options.some(o => !o.text)) {
                showToast('Добавьте хотя бы один вариант ответа с текстом'); return;
            }
            try {
                if (this.editId) {
                    await makeRequest('/admin/testsAdmin.php?action=question', { method: 'PUT', body: { ...this.form, id: this.editId } });
                } else {
                    await makeRequest('/admin/testsAdmin.php?action=question', { method: 'POST', body: this.form });
                }
                this.closeModal();
                await this.load();
            } catch(e) { console.error(e); showToast('Ошибка сохранения'); }
        },
        async deleteQuestion(id) {
            if (!await showConfirm('Удалить вопрос? Все варианты ответов также будут удалены.')) return;
            await makeRequest(`/admin/testsAdmin.php?action=question`, { method: 'DELETE', body: { id } });
            await this.load();
        }
    },
    template: `
        <div class="page-card">
            <h2 class="page-title">Управление тестами</h2>
            <div class="admin-toolbar">
                <div class="filter-group">
                    <i class="fas fa-layer-group"></i>
                    <label>Уровень:</label>
                    <select v-model="filterLevel">
                        <option value="">Все уровни</option>
                        <option value="1">Поверхностный</option>
                        <option value="2">Углублённый</option>
                    </select>
                </div>
                <div class="filter-group">
                    <i class="fas fa-tags"></i>
                    <label>Специальность:</label>
                    <select v-model="filterSpecialty">
                        <option value="">Все</option>
                        <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                    </select>
                </div>
                <div class="toolbar-divider"></div>
                <button class="btn" @click="openModal()"><i class="fas fa-plus"></i> Добавить вопрос</button>
                <span class="results-count">Вопросов: <strong>{{ questions.length }}</strong></span>
            </div>
            <div class="table-scroll"><table class="data-table">
                <thead><tr><th>ID</th><th>Уровень</th><th>Вопрос</th><th>Специальность</th><th>Вариантов</th><th>Действия</th></tr></thead>
                <tbody>
                    <tr v-for="q in questions" :key="q.id">
                        <td>{{ q.id }}</td>
                        <td>{{ q.level == 1 ? 'Поверхностный' : 'Углублённый' }}</td>
                        <td>{{ q.text }}</td>
                        <td>{{ q.specialty_name || '—' }}</td>
                        <td>{{ q.options ? q.options.length : 0 }}</td>
                        <td>
                            <button class="btn-outline" @click="openModal(q)">Ред</button>
                            <button class="btn-outline" @click="deleteQuestion(q.id)">Уд</button>
                        </td>
                    </tr>
                </tbody>
            </table></div>
            <div v-if="modal" class="modal" @click.self="closeModal">
                <div class="modal-content">
                    <h3>{{ editId ? 'Редактировать' : 'Добавить' }} вопрос</h3>
                    <div class="form-group">
                        <label>Уровень</label>
                        <select v-model="form.level">
                            <option value="1">Поверхностный</option>
                            <option value="2">Углублённый</option>
                        </select>
                    </div>
                    <div class="form-group"><label>Текст вопроса *</label><textarea v-model="form.text" rows="2"></textarea></div>
                    <div v-if="form.level == 2" class="form-group">
                        <label>Специальность (для углублённого)</label>
                        <select v-model="form.specialty_id">
                            <option :value="null">— Выберите —</option>
                            <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                        </select>
                    </div>
                    <div class="answers-block">
                        <div class="answers-block-title">
                            Варианты ответов
                            <span class="answers-count-badge">{{ form.options.length }}</span>
                        </div>
                        <div class="options-list">
                            <div v-for="(opt, idx) in form.options" :key="idx" class="option-row">
                                <span class="option-num">{{ idx + 1 }}</span>
                                <input class="option-text-input" v-model="opt.text" placeholder="Текст варианта">
                                <select v-if="form.level == 1" class="option-weight-select" v-model="opt.weight_specialty_id">
                                    <option :value="null">— Вес (специальность) —</option>
                                    <option v-for="s in specialties" :key="s.id" :value="s.id">{{ s.name }}</option>
                                </select>
                                <button class="btn-remove-option" @click="removeOption(idx)">✕ Удалить</button>
                            </div>
                        </div>
                        <button class="btn-add-option" @click="addOption">+ Добавить вариант</button>
                    </div>
                    <div class="modal-actions">
                        <button class="btn" @click="save">Сохранить</button>
                        <button class="btn-outline" @click="closeModal">Отмена</button>
                    </div>
                </div>
            </div>
        </div>
    `
};

const Forbidden = {
    template: '<div class="page-card"><h2 class="page-title">Доступ запрещён</h2><p>У вас нет прав для просмотра этой страницы.</p><router-link to="/" class="btn">На главную</router-link></div>'
};

const NotFound = {
    template: '<div class="page-card"><h2 class="page-title">Страница не найдена (404)</h2><router-link to="/" class="btn">На главную</router-link></div>'
};

// МАРШРУТЫ
const routes = [
    { path: '/', component: HomePage, meta: { public: true } },
    { path: '/about', component: AboutPage, meta: { public: true } },
    { path: '/login', component: LoginPage, meta: { public: true } },
    { path: '/register', component: RegisterPage, meta: { public: true } },
    { path: '/forbidden', component: Forbidden, meta: { public: true } },
    { path: '/dashboard', component: Dashboard, meta: { role: 'student' } },
    { path: '/my-tests', component: MyTests, meta: { role: 'student' } },
    { path: '/test', component: TestWizard, meta: { role: 'student' } },
    { path: '/recommendations', component: Recommendations, meta: { role: 'student' } },
    { path: '/chats', component: Chats, meta: { role: 'student' } },
    { path: '/profile', component: Profile, meta: { role: 'student' } },
    { path: '/rep/dashboard', component: RepDashboard, meta: { role: 'company_rep' } },
    { path: '/rep/chats', component: RepChats, meta: { role: 'company_rep' } },
    { path: '/rep/profile', component: RepProfile, meta: { role: 'company_rep' } },
    { path: '/rep/company', component: RepCompany, meta: { role: 'company_rep' } },
    { path: '/admin', component: AdminDashboard, meta: { role: 'admin' } },
    { path: '/admin/users', component: AdminUsers, meta: { role: 'admin' } },
    { path: '/admin/specialties', component: AdminSpecialties, meta: { role: 'admin' } },
    { path: '/admin/colleges', component: AdminColleges, meta: { role: 'admin' } },
    { path: '/admin/companies', component: AdminCompanies, meta: { role: 'admin' } },
    { path: '/admin/tests', component: AdminTests, meta: { role: 'admin' } },
    { path: '/:pathMatch(.*)*', component: NotFound, meta: { public: true } }
];

const router = VueRouter.createRouter({
    history: VueRouter.createWebHistory(),
    routes
});

router.beforeEach(async (to, from, next) => {
    await fetchRole();
    if (to.meta.public || (to.meta.role && userState.role === to.meta.role)) {
        next();
    } else if (userState.role !== 'guest') {
        next('/forbidden');
    } else {
        next('/login');
    }
});

// ДИАЛОГ ПОДТВЕРЖДЕНИЯ
const confirmState = Vue.reactive({ visible: false, message: '', resolve: null });

function showConfirm(message) {
    return new Promise(resolve => {
        confirmState.message = message;
        confirmState.visible = true;
        confirmState.resolve = resolve;
    });
}

// УВЕДОМЛЕНИЯ
const toastState = Vue.reactive({ toasts: [] });
let _toastId = 0;

function showToast(message, type) {
    if (!type || type === 'auto') {
        const l = (message || '').toLowerCase();
        if (l.includes('ошибк') || l.includes('error') || l.includes('неверн') || l.includes('обязател') || l.includes('невозможно')) {
            type = 'error';
        } else if (l.includes('обновлён') || l.includes('сохранен') || l.includes('успеш') || l.includes('обновлен')) {
            type = 'success';
        } else if (l.includes('пожалуйста') || l.includes('выберите') || l.includes('введите') || l.includes('добавьте')) {
            type = 'warning';
        } else {
            type = 'info';
        }
    }
    const id = ++_toastId;
    toastState.toasts.push({ id, message, type });
    setTimeout(() => { const i = toastState.toasts.findIndex(t => t.id === id); if (i !== -1) toastState.toasts.splice(i, 1); }, 4500);
}

// КОРНЕВОЙ КОМПОНЕНТ
const App = {
    data() {
        return {
            toastState,
            confirmState,
            menuOpen: false,
            roles: [
                { value: 'guest', label: 'Гость' },
                { value: 'student', label: 'Школьник' },
                { value: 'company_rep', label: 'Представитель' },
                { value: 'admin', label: 'Администратор' }
            ]
        };
    },
    computed: {
        roleLabel() {
            const r = this.roles.find(r => r.value === this.$userState.role);
            return r ? r.label : '';
        },
        navItems() {
            const map = {
                guest: [
                    { path: '/', label: 'Главная', icon: 'fas fa-home' },
                    { path: '/about', label: 'О проекте', icon: 'fas fa-info-circle' },
                    { path: '/login', label: 'Вход', icon: 'fas fa-sign-in-alt' },
                    { path: '/register', label: 'Регистрация', icon: 'fas fa-user-plus' }
                ],
                student: [
                    { path: '/dashboard', label: 'Кабинет', icon: 'fas fa-user' },
                    { path: '/my-tests', label: 'Мои тесты', icon: 'fas fa-history' },
                    { path: '/test', label: 'Новый тест', icon: 'fas fa-play' },
                    { path: '/recommendations', label: 'Рекомендации', icon: 'fas fa-graduation-cap' },
                    { path: '/chats', label: 'Сообщения', icon: 'fas fa-comment-dots' },
                    { path: '/profile', label: 'Профиль', icon: 'fas fa-id-card' }
                ],
                company_rep: [
                    { path: '/rep/dashboard', label: 'Панель', icon: 'fas fa-tachometer-alt' },
                    { path: '/rep/chats', label: 'Диалоги', icon: 'fas fa-comments' },
                    { path: '/rep/profile', label: 'Профиль', icon: 'fas fa-user-edit' },
                    { path: '/rep/company', label: 'Компания', icon: 'fas fa-building' }
                ],
                admin: [
                    { path: '/admin', label: 'Дашборд', icon: 'fas fa-chart-pie' },
                    { path: '/admin/users', label: 'Пользователи', icon: 'fas fa-users' },
                    { path: '/admin/specialties', label: 'Специальности', icon: 'fas fa-tags' },
                    { path: '/admin/colleges', label: 'Колледжи', icon: 'fas fa-university' },
                    { path: '/admin/companies', label: 'Компании', icon: 'fas fa-briefcase' },
                    { path: '/admin/tests', label: 'Тесты', icon: 'fas fa-poll' }
                ]
            };
            return map[this.$userState.role] || [];
        }
    },
    methods: {
        confirmAnswer(val) { confirmState.visible = false; if (confirmState.resolve) { confirmState.resolve(val); confirmState.resolve = null; } },
        closeToast(id) { const i = this.toastState.toasts.findIndex(t => t.id === id); if (i !== -1) this.toastState.toasts.splice(i, 1); },
        async setRole(role) {
            if (role === 'guest') {
                await logout();
                this.$router.push('/');
            } else {
                this.$router.push('/login');
            }
        },
        async doLogout() {
            await logout();
            this.$router.push('/');
        }
    },
    template: `
        <div class="app-container">
            <!-- ШАПКА -->
            <div class="header">
                <div class="logo">
                    <h1>Профориентатор</h1>
                    <p>Найди свой путь</p>
                </div>
                <div class="header-right desktop-only">
                    <div class="role-selector" v-if="$userState.user">
                        <span class="user-name-label">{{ $userState.user.name }} ({{ roleLabel }})</span>
                        <button class="btn-outline" @click="doLogout">Выйти</button>
                    </div>
                    <div class="role-selector" v-else>
                        <button v-for="r in roles" :key="r.value" class="role-btn" @click="setRole(r.value)">{{ r.label }}</button>
                    </div>
                </div>
                <button class="hamburger mobile-only" @click="menuOpen = !menuOpen" :class="{ open: menuOpen }" aria-label="Меню">
                    <span></span><span></span><span></span>
                </button>
            </div>

            <!-- ВЫДВИЖНОЕ МЕНЮ (мобильное) -->
            <transition name="drawer">
                <div class="mobile-drawer" v-if="menuOpen" @click.self="menuOpen = false">
                    <div class="mobile-drawer-panel">
                        <div class="drawer-header">
                            <span class="drawer-title">Меню</span>
                            <button class="drawer-close" @click="menuOpen = false">&#x2715;</button>
                        </div>
                        <div class="drawer-user" v-if="$userState.user">
                            <i class="fas fa-user-circle"></i>
                            <div>
                                <div class="drawer-user-name">{{ $userState.user.name }}</div>
                                <div class="drawer-user-role">{{ roleLabel }}</div>
                            </div>
                        </div>
                        <nav class="drawer-nav" v-if="navItems.length">
                            <router-link
                                v-for="item in navItems"
                                :key="item.path"
                                :to="item.path"
                                class="drawer-link"
                                active-class="active"
                                @click="menuOpen = false"
                            >
                                <i :class="item.icon"></i>
                                <span>{{ item.label }}</span>
                            </router-link>
                        </nav>
                        <div class="drawer-footer">
                            <div v-if="$userState.user">
                                <button class="drawer-logout" @click="doLogout(); menuOpen = false">
                                    <i class="fas fa-sign-out-alt"></i> Выйти
                                </button>
                            </div>
                            <div v-else class="drawer-guest-btns">
                                <button v-for="r in roles" :key="r.value" class="role-btn full-w" @click="setRole(r.value); menuOpen = false">{{ r.label }}</button>
                            </div>
                        </div>
                    </div>
                </div>
            </transition>

            <div class="main-layout">
                <aside class="sidebar" v-if="navItems.length">
                    <ul class="nav-menu">
                        <li v-for="item in navItems" :key="item.path" class="nav-item">
                            <router-link :to="item.path" class="nav-link" active-class="active">
                                <i :class="item.icon"></i>
                                <span>{{ item.label }}</span>
                            </router-link>
                        </li>
                    </ul>
                </aside>
                <main class="content-area">
                    <router-view />
                </main>
            </div>
            <footer>© 2025 Профориентационный портал</footer>
            <!-- CONFIRM DIALOG -->
            <div class="confirm-overlay" v-if="confirmState.visible" @click.self="confirmAnswer(false)">
                <div class="confirm-box" @click.stop>
                    <p class="confirm-message">{{ confirmState.message }}</p>
                    <div class="confirm-actions">
                        <button class="btn btn--danger" @click="confirmAnswer(true)">Удалить</button>
                        <button class="btn-outline" @click="confirmAnswer(false)">Отмена</button>
                    </div>
                </div>
            </div>

            <!-- TOAST NOTIFICATIONS -->
            <div class="toast-backdrop" v-if="toastState.toasts.length" @click.self="closeToast(toastState.toasts[0].id)"></div>
            <transition-group name="toast" tag="div" class="toast-container">
                <div v-for="t in toastState.toasts" :key="t.id"
                     :class="['toast', 'toast--' + t.type]"
                     @click.stop>
                    <span class="toast-icon">
                        <i v-if="t.type==='success'" class="fas fa-check-circle"></i>
                        <i v-else-if="t.type==='error'" class="fas fa-times-circle"></i>
                        <i v-else-if="t.type==='warning'" class="fas fa-exclamation-triangle"></i>
                        <i v-else class="fas fa-info-circle"></i>
                    </span>
                    <span class="toast-message">{{ t.message }}</span>
                    <button class="toast-close" @click="closeToast(t.id)">&#x2715;</button>
                </div>
            </transition-group>
        </div>
    `
};



//ЗАПУСК
const app = Vue.createApp(App);
app.use(router);
app.config.globalProperties.$userState = userState;
app.config.globalProperties.$makeRequest = makeRequest;
app.mount('#app');

// ЭФФЕКТ СКРОЛЛА
(function initScrollBehavior() {
    let lastScrollY = window.scrollY;
    let ticking = false;

    function isDesktopLayout() {
        return window.innerWidth >= 1024;
    }

    function getHeaderHeight() {
        const h = document.querySelector('.header');
        return h ? h.getBoundingClientRect().height : 80;
    }

    function onScroll() {
        if (!ticking) {
            requestAnimationFrame(() => {
                const header = document.querySelector('.header');
                if (!header) { ticking = false; return; }

                const currentScrollY = window.scrollY;
                const scrollingDown = currentScrollY > lastScrollY;
                const pastThreshold = currentScrollY > 60;
                const desktop = isDesktopLayout();

                if (desktop) {
                    // Desktop/Laptop
                    if (scrollingDown && pastThreshold) {
                        header.classList.add('header--hidden');
                    } else {
                        header.classList.remove('header--hidden');
                    }
                    // Sticky sidebar
                    const sidebar = document.querySelector('.sidebar');
                    if (sidebar) {
                        const hh = getHeaderHeight();
                        if (!scrollingDown || !pastThreshold) {
                            sidebar.style.top = (hh + 16) + 'px';
                        } else {
                            sidebar.style.top = '24px';
                        }
                    }
                } else {
                    // Tablet/Mobile
                    header.classList.remove('header--hidden');
                    const sidebar = document.querySelector('.sidebar');
                    if (sidebar) { sidebar.style.top = ''; }
                }

                lastScrollY = currentScrollY;
                ticking = false;
            });
            ticking = true;
        }
    }

    // При смене размера окна — сбрасываем состояние
    window.addEventListener('resize', () => {
        const header = document.querySelector('.header');
        const sidebar = document.querySelector('.sidebar');
        if (header) header.classList.remove('header--hidden');
        if (sidebar) sidebar.style.top = '';
        lastScrollY = window.scrollY;
    }, { passive: true });

    window.addEventListener('scroll', onScroll, { passive: true });
}());