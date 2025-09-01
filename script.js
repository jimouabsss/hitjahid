// =======================================================
// 1. إعدادات Firebase - قم بملء هذه البيانات بنفسك
// =======================================================
const firebaseConfig = {
    apiKey: "AIzaSyA6tLuc8vHuDfx4U9RPlrzooYqIOVss-6g",
    authDomain: "hitjahid-52a14.firebaseapp.com",
    databaseURL: "https://hitjahid-52a14-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "hitjahid-52a14",
    storageBucket: "hitjahid-52a14.firebasestorage.app",
    messagingSenderId: "591608449840",
    appId: "1:591608449840:web:0bd3c9ce231341dbb256f5"
  };

// =======================================================
// 2. تهيئة التطبيق والوصول للعناصر
// =======================================================
const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// متغيرات لحفظ حالة اللعبة
let currentPlayerName = null;
let chosenCharacter = null;

// الوصول للشاشات
const loginScreen = document.getElementById('login-screen');
const characterScreen = document.getElementById('character-screen');
const gameScreen = document.getElementById('game-screen');

// عناصر واجهة المستخدم
const nameInput = document.getElementById('name-input');
const nextBtn = document.getElementById('next-btn');
const characterOptions = document.querySelectorAll('.character-option');
const chosenCharacterImg = document.getElementById('chosen-character-img');
const hitBtn = document.getElementById('hit-btn');
const playerNameDisplay = document.getElementById('player-name-display');
const playerHitsDisplay = document.getElementById('player-hits-display');
const leaderboardList = document.getElementById('leaderboard-list');

const hitSound = new Audio('hit.mp3');

// =======================================================
// 3. دوال الانتقال بين الشاشات
// =======================================================
function showScreen(screenToShow) {
    document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
    screenToShow.classList.add('active');
}

// =======================================================
// 4. دوال التعامل مع Firebase
// =======================================================
// دالة لتسجيل لاعب جديد أو دخوله
async function registerPlayer(playerName) {
    const playerRef = database.ref('players/' + playerName);
    const snapshot = await playerRef.once('value');

    if (!snapshot.exists()) {
        playerRef.set({ hits: 0, character: 0 }); // character 0 মানে لم يختر بعد
    }
}

// دالة لتحديث شخصية اللاعب المختارة
function updatePlayerCharacter(charId) {
    if (!currentPlayerName) return;
    database.ref('players/' + currentPlayerName + '/character').set(charId);
}

// دالة لزيادة عدد الضربات
function incrementHit() {
    if (!currentPlayerName) return;
    const playerHitsRef = database.ref('players/' + currentPlayerName + '/hits');
    playerHitsRef.transaction((currentHits) => (currentHits || 0) + 1);
}

// دالة للاستماع لتحديثات بيانات اللاعب الحالي (عداد الضربات)
function listenForPlayerHits() {
    if (!currentPlayerName) return;
    const playerHitsRef = database.ref('players/' + currentPlayerName + '/hits');
    playerHitsRef.on('value', (snapshot) => {
        const hits = snapshot.val() || 0;
        playerHitsDisplay.textContent = hits;
    });
}

// دالة للاستماع لقائمة المتصدرين (الخاصة بنفس الشخصية)
function listenForLeaderboardUpdates() {
    if (!chosenCharacter) return;
    const playersRef = database.ref('players');
    
    playersRef.orderByChild('hits').on('value', (snapshot) => {
        const competitors = [];
        snapshot.forEach((childSnapshot) => {
            const playerData = childSnapshot.val();
            // اعرض فقط اللاعبين الذين اختاروا نفس الشخصية
            if (playerData.character === chosenCharacter) {
                competitors.push({
                    name: childSnapshot.key,
                    hits: playerData.hits
                });
            }
        });
        updateLeaderboardUI(competitors.reverse());
    });
}

// =======================================================
// 5. دوال تحديث واجهة المستخدم
// =======================================================
function updateLeaderboardUI(players) {
    leaderboardList.innerHTML = '';
    players.forEach(player => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${player.name}</span><span>${player.hits} ضربة</span>`;
        leaderboardList.appendChild(li);
    });
}

function handleHit() {
    hitSound.currentTime = 0;
    hitSound.play();
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 300);
    incrementHit();
}

// =======================================================
// 6. ربط الأحداث
// =======================================================
// عند الضغط على زر "التالي" بعد كتابة الاسم
nextBtn.addEventListener('click', () => {
    const playerName = nameInput.value.trim();
    if (playerName === '') {
        alert('من فضلك اكتب اسمك أولا!');
        return;
    }
    currentPlayerName = playerName;
    playerNameDisplay.textContent = playerName; // عرض اسم اللاعب في شاشة اللعبة
    registerPlayer(playerName).then(() => {
        showScreen(characterScreen); // الانتقال لشاشة اختيار الشخصية
    });
});

// عند اختيار شخصية
characterOptions.forEach(option => {
    option.addEventListener('click', () => {
        chosenCharacter = option.dataset.char; // نحفظ الشخصية المختارة "1" or "2"
        updatePlayerCharacter(chosenCharacter);
        
        // عرض الصورة المختارة في شاشة اللعب
        chosenCharacterImg.src = `${chosenCharacter}.jpg`;

        // بدء اللعبة
        showScreen(gameScreen);
        listenForPlayerHits(); // ابدأ الاستماع لعداد ضرباتك
        listenForLeaderboardUpdates(); // ابدأ الاستماع لعدادات المنافسين
    });
});

// عند الضغط على زر الضرب
hitBtn.addEventListener('click', handleHit);