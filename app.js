const PIN_CODE = "123456";
const MAPS_LIST = ["Dune", "Breeze", "Rust", "Sandstone", "Hanami", "Province", "Zone 7"];
let currentMapFilter = "ALL";

let db = JSON.parse(localStorage.getItem('pro_esports_db_v2')) || {
    players: {},
    upcoming: [],
    history: []
};

function commit() {
    localStorage.setItem('pro_esports_db_v2', JSON.stringify(db));
    renderAll();
}

function toggleMenu() {
    document.getElementById('navDrawer').classList.toggle('open');
}

function switchSection(id, btn) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('sec-' + id).classList.add('active');
    btn.classList.add('active');
    document.getElementById('navDrawer').classList.remove('open');
}

function openAdmin() {
    document.getElementById('adminModal').classList.add('open');
    buildPlayerFields();
}

function closeAdmin() {
    document.getElementById('adminModal').classList.remove('open');
}

function unlockAdmin() {
    if (document.getElementById('pinInput').value === PIN_CODE) {
        document.getElementById('pinScreen').style.display = 'none';
        document.getElementById('adminWorkspace').style.display = 'block';
    } else {
        alert('Неверный PIN-код');
    }
}

function switchAdmTab(tab, btn) {
    document.querySelectorAll('.adm-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.adm-tab').forEach(t => t.classList.remove('active'));
    document.getElementById('adm-' + tab).classList.add('active');
    btn.classList.add('active');
}

function buildPlayerFields() {
    const ourBox = document.getElementById('ourInputs');
    const enBox = document.getElementById('enemyInputs');
    ourBox.innerHTML = '';
    enBox.innerHTML = '';

    const savedPlayers = Object.keys(db.players);

    for (let i = 0; i < 5; i++) {
        const pName = savedPlayers[i] || '';
        const pRole = pName && db.players[pName] ? db.players[pName].role : 'Rifler';

        ourBox.innerHTML += `
            <div class="player-input-grid">
                <input type="text" class="o-nick" value="${pName}" placeholder="Игрок ${i+1}">
                <select class="o-role">
                    <option value="Rifler" ${pRole==='Rifler'?'selected':''}>Rifler</option>
                    <option value="IGL" ${pRole==='IGL'?'selected':''}>IGL</option>
                    <option value="AWP" ${pRole==='AWP'?'selected':''}>AWP</option>
                    <option value="Entry" ${pRole==='Entry'?'selected':''}>Entry</option>
                    <option value="Support" ${pRole==='Support'?'selected':''}>Support</option>
                </select>
                <input type="number" class="o-k" placeholder="K" min="0">
                <input type="number" class="o-d" placeholder="D" min="0">
            </div>`;

        enBox.innerHTML += `
            <div class="player-input-grid" style="grid-template-columns: 2fr 1fr 1fr;">
                <input type="text" class="e-nick" placeholder="Соперник ${i+1}">
                <input type="number" class="e-k" placeholder="K" min="0">
                <input type="number" class="e-d" placeholder="D" min="0">
            </div>`;
    }
}

function calcRating(k, d, matches) {
    if (matches === 0) return "0.00";
    const kd = d === 0 ? k : k / d;
    const kpr = k / (matches * 16);
    const rating = (kd * 0.65) + (kpr * 0.45) + 0.15;
    return rating.toFixed(2);
}

function saveMatch() {
    const opp = document.getElementById('mOpponent').value.trim() || 'Unknown Team';
    const map = document.getElementById('mMap').value;
    const ourScore = parseInt(document.getElementById('mOurScore').value) || 0;
    const enScore = parseInt(document.getElementById('mEnScore').value) || 0;

    const oNicks = document.querySelectorAll('.o-nick');
    const oRoles = document.querySelectorAll('.o-role');
    const oKs = document.querySelectorAll('.o-k');
    const oDs = document.querySelectorAll('.o-d');

    const eNicks = document.querySelectorAll('.e-nick');
    const eKs = document.querySelectorAll('.e-k');
    const eDs = document.querySelectorAll('.e-d');

    let ourMatch = [];
    let enMatch = [];
    let mvpPlayer = { nick: '—', score: -999 };

    for (let i = 0; i < 5; i++) {
        const nick = oNicks[i].value.trim();
        const role = oRoles[i].value;
        const k = parseInt(oKs[i].value) || 0;
        const d = parseInt(oDs[i].value) || 0;

        if (nick) {
            if (!db.players[nick]) {
                db.players[nick] = { kills: 0, deaths: 0, matches: 0, role: role };
            }
            db.players[nick].kills += k;
            db.players[nick].deaths += d;
            db.players[nick].matches += 1;
            db.players[nick].role = role;

            ourMatch.push({ nick, k, d });

            const impact = k - (d * 0.7);
            if (impact > mvpPlayer.score) {
                mvpPlayer = { nick, score: impact, k, d };
            }
        }

        const enNick = eNicks[i].value.trim() || `Enemy ${i+1}`;
        const ek = parseInt(eKs[i].value) || 0;
        const ed = parseInt(eDs[i].value) || 0;
        enMatch.push({ nick: enNick, k: ek, d: ed });
    }

    if (ourMatch.length === 0) return alert('Впишите хотя бы одного игрока нашей команды!');

    db.history.unshift({
        id: Date.now(),
        date: new Date().toLocaleDateString('ru-RU'),
        opponent: opp,
        map,
        ourScore,
        enScore,
        mvp: mvpPlayer,
        ourTeam: ourMatch,
        enemyTeam: enMatch
    });

    commit();
    buildPlayerFields();
    alert('Матч добавлен! MVP и общий K/D обновлены.');
}
function saveUpcoming() {
    const opp = document.getElementById('uOpponent').value.trim();
    const tour = document.getElementById('uTournament').value.trim() || 'Official Match';
    const date = document.getElementById('uDate').value.trim();
    const map = document.getElementById('uMap').value;

    if (!opp || !date) return alert('Укажите соперника и время матча');

    db.upcoming.unshift({ id: Date.now(), opponent: opp, tournament: tour, date, map });
    document.getElementById('uOpponent').value = '';
    document.getElementById('uDate').value = '';
    commit();
    alert('Анонс опубликован!');
}

function deleteUpcoming(id) {
    db.upcoming = db.upcoming.filter(m => m.id !== id);
    commit();
}

function setFilter(mapName, btn) {
    currentMapFilter = mapName;
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    renderHistory();
}

function exportData() {
    const code = JSON.stringify(db);
    navigator.clipboard.writeText(code).then(() => {
        alert('Код базы скопирован! Отправьте его в Telegram или сохраните в заметках.');
    });
}

function importData() {
    try {
        const parsed = JSON.parse(document.getElementById('importBox').value.trim());
        if (parsed.players && parsed.history) {
            db = parsed;
            commit();
            alert('База данных успешно загружена!');
        } else {
            alert('Неверный формат кода');
        }
    } catch (e) {
        alert('Ошибка чтения кода. Проверьте, что скопировали его полностью.');
    }
}

function wipeAll() {
    if (confirm('Вы уверены? Все матчи, анонсы и K/D игроков будут удалены.')) {
        db = { players: {}, upcoming: [], history: [] };
        commit();
        buildPlayerFields();
    }
}

function renderAll() {
    renderKPI();
    renderRoster();
    renderMaps();
    renderUpcoming();
    renderHistory();
}

function renderKPI() {
    const total = db.history.length;
    const wins = db.history.filter(m => m.ourScore > m.enScore).length;
    const winrate = total === 0 ? 0 : Math.round((wins / total) * 100);
    document.getElementById('kpiWinrate').innerText = `${winrate}%`;

    let totalK = 0, totalD = 0;
    Object.values(db.players).forEach(p => {
        totalK += p.kills;
        totalD += p.deaths;
    });
    const avgKd = totalD === 0 ? totalK.toFixed(2) : (totalK / totalD).toFixed(2);
    document.getElementById('kpiTeamKd').innerText = avgKd;

    if (total === 0) {
        document.getElementById('kpiStreak').innerText = '—';
    } else {
        const firstWin = db.history[0].ourScore > db.history[0].enScore;
        let count = 0;
        for (let m of db.history) {
            if ((m.ourScore > m.enScore) === firstWin) count++;
            else break;
        }
        document.getElementById('kpiStreak').innerHTML = firstWin
            ? `<span class="win">${count}W 🔥</span>`
            : `<span class="loss">${count}L</span>`;
    }

    let bestMap = '—';
    let bestWr = -1;
    MAPS_LIST.forEach(map => {
        const mapGames = db.history.filter(m => m.map === map);
        if (mapGames.length > 0) {
            const mapWins = mapGames.filter(m => m.ourScore > m.enScore).length;
            const wr = mapWins / mapGames.length;
            if (wr > bestWr) {
                bestWr = wr;
                bestMap = `${map} (${Math.round(wr*100)}%)`;
            }
        }
    });
    document.getElementById('kpiBestMap').innerText = bestMap;
    document.getElementById('upBadge').innerText = db.upcoming.length;
    document.getElementById('histBadge').innerText = db.history.length;
}

function renderRoster() {
    const tbody = document.getElementById('rosterBody');
    const entries = Object.entries(db.players);

    if (entries.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Состав пуст. Добавьте сыгранный матч через ⚙️</td></tr>`;
        return;
    }

    entries.sort((a, b) => {
        const rA = parseFloat(calcRating(a[1].kills, a[1].deaths, a[1].matches));
        const rB = parseFloat(calcRating(b[1].kills, b[1].deaths, b[1].matches));
        return rB - rA;
    });

    tbody.innerHTML = entries.map(([nick, s]) => {
        const kd = s.deaths === 0 ? s.kills.toFixed(2) : (s.kills / s.deaths).toFixed(2);
        const diff = s.kills - s.deaths;
        const diffStr = diff > 0 ? `<span class="win">+${diff}</span>` : `<span class="loss">${diff}</span>`;
        const rating = calcRating(s.kills, s.deaths, s.matches);
        const isLow = parseFloat(rating) < 1.0;

        return `
            <tr>
                <td><strong>${nick}</strong><span class="role-tag">${s.role || 'Rifler'}</span></td>
                <td>${s.matches}</td>
                <td>${s.kills} / ${s.deaths}</td>
                <td>${diffStr}</td>
                <td><span class="badge-kd">${kd}</span></td>
                <td><span class="rating-pill ${isLow ? 'low' : ''}">${rating}</span></td>
            </tr>`;
    }).join('');
}

function renderMaps() {
    const box = document.getElementById('mapsContainer');
    if (db.history.length === 0) {
        box.innerHTML = `<div class="empty-state">Сыграйте хотя бы 1 матч для расчёта статистики по картам</div>`;
        return;
    }

    box.innerHTML = MAPS_LIST.map(map => {
        const games = db.history.filter(m => m.map === map);
        const wins = games.filter(m => m.ourScore > m.enScore).length;
        const wr = games.length === 0 ? 0 : Math.round((wins / games.length) * 100);

        return `
            <div class="map-stat-row">
                <div class="map-stat-top">
                    <span>${map} <span style="color:var(--text-muted); font-weight:400;">(${wins}W - ${games.length - wins}L)</span></span>
                    <span style="color:var(--accent);">${wr}%</span>
                </div>
                <div class="progress-bg">
                    <div class="progress-fill" style="width: ${wr}%"></div>
                </div>
            </div>`;
    }).join('');
}

function renderUpcoming() {
    const box = document.getElementById('upcomingContainer');
    if (db.upcoming.length === 0) {
        box.innerHTML = `<div class="card empty-state">Запланированных матчей нет</div>`;
        return;
    }

    box.innerHTML = db.upcoming.map(m => `
        <div class="card">
            <div class="match-top">
                <div>
                    <div style="font-size:11px; color:var(--accent); font-weight:700;">${m.tournament}</div>
                    <strong style="font-size:16px;">VS ${m.opponent}</strong>
                </div>
                <div>
                    <span class="map-badge">${m.map}</span>
                    <button class="del-small" onclick="deleteUpcoming(${m.id})" title="Удалить">✕</button>
                </div>
            </div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:8px;">🕒 ${m.date}</div>
        </div>`).join('');
}

function renderHistory() {
    const box = document.getElementById('historyContainer');
    const filtered = currentMapFilter === 'ALL'
        ? db.history
        : db.history.filter(m => m.map === currentMapFilter);

    if (filtered.length === 0) {
        box.innerHTML = `<div class="card empty-state">Матчей по выбранному фильтру нет</div>`;
        return;
    }

    box.innerHTML = filtered.map(m => {
        const isWin = m.ourScore > m.enScore;
        return `
            <div class="card">
                <div class="match-top">
                    <div>
                        <span class="map-badge">${m.map}</span>
                        <strong style="margin-left:8px; font-size:15px;">VS ${m.opponent}</strong>
                        <span style="font-size:11px; color:var(--text-muted); margin-left:6px;">${m.date}</span>
                    </div>
                    <div class="score-val ${isWin ? 'win' : 'loss'}">${m.ourScore} : ${m.enScore}</div>
                </div>

                ${m.mvp ? `<div class="mvp-banner">👑 MVP матча: <strong>${m.mvp.nick}</strong> (${m.mvp.k}K / ${m.mvp.d}D)</div>` : ''}

                <div class="rosters-grid">
                    <div class="roster-col">
                        <h4>Наш состав</h4>
                        ${m.ourTeam.map(p => `<div class="p-line"><span>${p.nick}</span><strong>${p.k}/${p.d}</strong></div>`).join('')}
                    </div>
                    <div class="roster-col">
                        <h4>${m.opponent}</h4>
                        ${m.enemyTeam.map(p => `<div class="p-line"><span>${p.nick}</span><span>${p.k}/${p.d}</span></div>`).join('')}
                    </div>
                </div>
            </div>`;
    }).join('');
}

renderAll();
