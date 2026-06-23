const cells = document.querySelectorAll('.cell');
const controls = document.getElementById('controls');
const startButton = document.getElementById('startButton');
const startButtonAI = document.getElementById('startButtonAI');
const networkButton = document.getElementById('networkButton');
const statusElement = document.getElementById('status');
const statusLabel = document.getElementById('statusLabel');
const statusMeta = document.getElementById('statusMeta');
const networkInfo = document.getElementById('networkInfo');
const networkLinkElement = document.getElementById('networkLink');
const copyLinkButton = document.getElementById('copyLinkButton');
const gameBoard = document.getElementById('gameBoard');
const gameActions = document.getElementById('gameActions');
const resetButton = document.getElementById('resetButton');
const backButton = document.getElementById('backButton');
const metaPanel = document.getElementById('metaPanel');
const modeChip = document.getElementById('modeChip');
const playerChip = document.getElementById('playerChip');
const toastElement = document.getElementById('toast');
const taglineElement = document.querySelector('.tagline');
const exportGifButton = document.getElementById('exportGifButton');
const gifCanvas = document.getElementById('gifCanvas');
const timerElement = document.getElementById('timer');
const timerText = document.getElementById('timerText');
const timerProgress = document.getElementById('timerProgress');
const progressBar = document.getElementById('progressBar');
const progressBarFill = document.getElementById('progressBarFill');
const difficultySelector = document.getElementById('difficultySelector');
const difficultyButtons = document.querySelectorAll('.btn--difficulty');
const backToDifficulty = document.getElementById('backToDifficulty');

const socket = io();

const TOAST_DURATION = 2200;
const MOVE_TIME_LIMIT = 10; // seconds per move

let mode = null; // 'local' | 'ai' | 'network'
let playerSymbol = 'X';
let currentPlayer = 'X';
let gameActive = false;
let computerMoveTimeout = null;
let networkGameId = null;
let isNetworkHost = false;
let networkReady = false;
let toastTimeout = null;
let aiDifficulty = 'normal'; // 'easy' | 'normal' | 'hard' | 'impossible'

// Timer variables
let moveTimer = null;
let timeRemaining = MOVE_TIME_LIMIT;
let timerStartTime = null;

// GIF recording variables
let gameFrames = [];
let isRecording = false;

const winPatterns = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

const toggleElement = (element, show) => {
    element.classList.toggle('is-hidden', !show);
};

const setStatus = (label, meta = '', variant = 'info') => {
    statusElement.dataset.variant = variant;
    statusLabel.textContent = label;
    statusMeta.textContent = meta;
};

const setModeInfo = () => {
    if (!mode) {
        toggleElement(metaPanel, false);
        return;
    }

    let modeText = 'Mode: -';
    let playerText = 'Player: -';

    if (mode === 'local') {
        modeText = 'Mod: Yerel';
        playerText = `Sıradaki: ${currentPlayer}`;
    } else if (mode === 'ai') {
        const difficultyNames = {
            'easy': 'Kolay',
            'normal': 'Normal',
            'hard': 'Zor',
            'impossible': 'İmkansız'
        };
        modeText = `Mod: AI (${difficultyNames[aiDifficulty]})`;
        playerText = `Sen: ${playerSymbol}`;
    } else if (mode === 'network') {
        modeText = 'Mod: Online';
        const baseText = `Sen: ${playerSymbol}`;
        playerText = networkGameId ? `${baseText} | Kod: ${networkGameId}` : baseText;
    }

    modeChip.textContent = modeText;
    playerChip.textContent = playerText;
    toggleElement(metaPanel, true);
};

const showGameUI = () => {
    toggleElement(controls, false);
    toggleElement(statusElement, true);
    toggleElement(gameBoard, true);
    toggleElement(gameActions, true);
    toggleElement(taglineElement, false);
    setModeInfo();
};

const showMenu = () => {
    toggleElement(controls, true);
    toggleElement(statusElement, false);
    toggleElement(gameBoard, false);
    toggleElement(gameActions, false);
    toggleElement(networkInfo, false);
    toggleElement(metaPanel, false);
    toggleElement(taglineElement, true);
    toggleElement(difficultySelector, false);
};

const showDifficultySelector = () => {
    toggleElement(controls, false);
    toggleElement(difficultySelector, true);
    toggleElement(taglineElement, false);
};

const cancelComputerMove = () => {
    if (computerMoveTimeout) {
        clearTimeout(computerMoveTimeout);
        computerMoveTimeout = null;
    }
};

const stopMoveTimer = () => {
    if (moveTimer) {
        clearInterval(moveTimer);
        moveTimer = null;
    }
    toggleElement(timerElement, false);
    toggleElement(progressBar, false);
};

const startMoveTimer = () => {
    stopMoveTimer();
    
    // Don't show timer for AI's turn (computer thinking)
    if (mode === 'ai' && currentPlayer !== playerSymbol) {
        return;
    }
    
    // Show timer for all active game states
    if (!gameActive) {
        return;
    }
    
    timeRemaining = MOVE_TIME_LIMIT;
    timerStartTime = Date.now();
    toggleElement(timerElement, true);
    toggleElement(progressBar, true);
    updateTimerDisplay();
    
    moveTimer = setInterval(() => {
        const elapsed = (Date.now() - timerStartTime) / 1000;
        timeRemaining = Math.max(0, MOVE_TIME_LIMIT - elapsed);
        
        updateTimerDisplay();
        
        if (timeRemaining <= 0) {
            stopMoveTimer();
            handleTimeOut();
        }
    }, 50); // Update every 50ms for smooth animation
};

const updateTimerDisplay = () => {
    const seconds = Math.ceil(timeRemaining);
    timerText.textContent = seconds;
    
    // Update progress circle
    const progress = timeRemaining / MOVE_TIME_LIMIT;
    const circumference = 2 * Math.PI * 45;
    const offset = circumference * (1 - progress);
    timerProgress.style.strokeDashoffset = offset;
    
    // Update progress bar
    const progressPercent = progress * 100;
    progressBarFill.style.width = `${progressPercent}%`;
    
    // Change color based on time remaining
    let color = '#00d4ff';
    if (timeRemaining <= 3) {
        color = '#ff3366';
    } else if (timeRemaining <= 5) {
        color = '#ffaa00';
    }
    
    timerProgress.style.stroke = color;
    timerText.style.color = color;
    progressBarFill.style.background = `linear-gradient(90deg, ${color}, ${color}dd)`;
};

const handleTimeOut = () => {
    if (!gameActive) return;
    
    showToast('Süre doldu! Random hamle yapılıyor...', 'warning');
    
    // Make random move
    const availableCells = Array.from(cells)
        .map((cell, index) => ({ cell, index }))
        .filter(item => item.cell.textContent === '');
    
    if (availableCells.length > 0) {
        const randomCell = availableCells[Math.floor(Math.random() * availableCells.length)];
        
        setTimeout(() => {
            performMove(randomCell.index, currentPlayer, { emit: mode === 'network' });
            
            // Trigger computer move if in AI mode and game is still active
            if (mode === 'ai' && gameActive && currentPlayer === 'O') {
                updateStatusForTurn();
                computerMoveTimeout = setTimeout(makeComputerMove, 450);
            }
        }, 500);
    }
};

const clearWinningCells = () => {
    cells.forEach(cell => cell.classList.remove('cell--win'));
};

const captureGameFrame = () => {
    if (!isRecording) return;
    
    const canvas = gifCanvas;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    
    // Set canvas size to higher resolution for better quality
    canvas.width = 600;
    canvas.height = 600;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#0f0c29');
    gradient.addColorStop(0.5, '#302b63');
    gradient.addColorStop(1, '#24243e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    
    // Vertical lines
    ctx.beginPath();
    ctx.moveTo(200, 0);
    ctx.lineTo(200, 600);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(400, 0);
    ctx.lineTo(400, 600);
    ctx.stroke();
    
    // Horizontal lines
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.lineTo(600, 200);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(0, 400);
    ctx.lineTo(600, 400);
    ctx.stroke();
    
    // Draw X and O symbols
    cells.forEach((cell, index) => {
        const row = Math.floor(index / 3);
        const col = index % 3;
        const x = col * 200 + 100;
        const y = row * 200 + 100;
        const symbol = cell.textContent;
        
        if (symbol === 'X') {
            ctx.strokeStyle = '#00d4ff';
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.shadowColor = 'rgba(0, 212, 255, 0.8)';
            ctx.shadowBlur = 20;
            
            ctx.beginPath();
            ctx.moveTo(x - 50, y - 50);
            ctx.lineTo(x + 50, y + 50);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(x + 50, y - 50);
            ctx.lineTo(x - 50, y + 50);
            ctx.stroke();
            
            ctx.shadowBlur = 0;
        } else if (symbol === 'O') {
            ctx.strokeStyle = '#ff3cac';
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.shadowColor = 'rgba(255, 60, 172, 0.8)';
            ctx.shadowBlur = 20;
            
            ctx.beginPath();
            ctx.arc(x, y, 50, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.shadowBlur = 0;
        }
        
        // Highlight winning cells with better effect
        if (cell.classList.contains('cell--win')) {
            ctx.fillStyle = 'rgba(0, 255, 136, 0.25)';
            ctx.fillRect(col * 200, row * 200, 200, 200);
            
            // Add glow border
            ctx.strokeStyle = 'rgba(0, 255, 136, 0.6)';
            ctx.lineWidth = 4;
            ctx.strokeRect(col * 200 + 2, row * 200 + 2, 196, 196);
        }
    });
    
    // Add frame to collection
    gameFrames.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
};

const startGifRecording = () => {
    gameFrames = [];
    isRecording = true;
    
    // Capture initial empty board
    captureGameFrame();
};

const stopGifRecording = () => {
    isRecording = false;
    
    // Show export button if we have frames
    if (gameFrames.length > 1) {
        toggleElement(exportGifButton, true);
    }
};

const generateGif = async () => {
    if (gameFrames.length === 0) {
        showToast('Kaydedilecek hamle yok!', 'warning');
        return;
    }
    
    showToast('GIF oluşturuluyor...', 'info');
    exportGifButton.disabled = true;
    exportGifButton.textContent = '⏳ Oluşturuluyor...';
    
    try {
        // Create GIF encoder with higher quality settings
        const gif = new GIF({
            workers: 4,
            quality: 1,
            width: 600,
            height: 600,
            workerScript: '/gif.worker.js',
            transparent: null,
            background: '#0f0c29',
            dither: false
        });
        
        // Add frames with delays
        gameFrames.forEach((frame, index) => {
            const canvas = document.createElement('canvas');
            canvas.width = 600;
            canvas.height = 600;
            const ctx = canvas.getContext('2d');
            ctx.putImageData(frame, 0, 0);
            
            // Improved timing: first frame longer, smooth transitions, last frame even longer
            let delay = 900;
            if (index === 0) delay = 1500;
            if (index === gameFrames.length - 1) delay = 3000;
            
            gif.addFrame(canvas, { delay });
        });
        
        // Render GIF
        gif.on('finished', (blob) => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `xox-game-${Date.now()}.gif`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            showToast('GIF başarıyla indirildi!', 'success');
            exportGifButton.disabled = false;
            exportGifButton.innerHTML = '<span class="btn-icon">📹</span> GIF İndir';
        });
        
        gif.render();
    } catch (error) {
        console.error('GIF generation error:', error);
        showToast('GIF oluştururken hata oluştu!', 'danger');
        exportGifButton.disabled = false;
        exportGifButton.innerHTML = '<span class="btn-icon">📹</span> GIF İndir';
    }
};

const resetBoard = () => {
    cancelComputerMove();
    stopMoveTimer();
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('x-cell', 'o-cell');
    });
    clearWinningCells();
};

const generateGameId = () => {
    return `${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
};

const showToast = (message, variant = 'info') => {
    if (!toastElement) {
        return;
    }

    toastElement.textContent = message;
    toastElement.dataset.variant = variant;
    toastElement.classList.add('is-visible');

    if (toastTimeout) {
        clearTimeout(toastTimeout);
    }

    toastTimeout = setTimeout(() => {
        toastElement.classList.remove('is-visible');
    }, TOAST_DURATION);
};

const updateBoardInteractivity = () => {
    const shouldEnable = gameActive && (
        mode === 'local' ||
        (mode === 'ai' && currentPlayer === playerSymbol) ||
        (mode === 'network' && networkReady && currentPlayer === playerSymbol)
    );

    gameBoard.classList.toggle('is-disabled', !shouldEnable);
};

const updateStatusForTurn = () => {
    setModeInfo();

    if (mode === 'network') {
        if (!networkReady) {
            const meta = isNetworkHost ? 'Linki paylaş ve rakibini bekle.' : 'Oyun sahibine bağlanıyor...';
            setStatus(isNetworkHost ? 'Rakip bekleniyor' : 'Bağlantı kuruluyor', meta, 'warning');
            updateBoardInteractivity();
            return;
        }

        if (!gameActive) {
            setStatus('Oyun duraklatıldı', 'Rakipten hamle veya reset bekleyin.', 'warning');
            updateBoardInteractivity();
            return;
        }

        if (currentPlayer === playerSymbol) {
            setStatus('Sıran sende', 'Hamleni tahtaya bırak.', 'success');
            startMoveTimer();
        } else {
            setStatus('Rakip bekleniyor', `Rakip ${currentPlayer} hamle yapacak.`, 'info');
            stopMoveTimer();
        }

        updateBoardInteractivity();
        return;
    }

    if (mode === 'ai') {
        if (!gameActive) {
            setStatus('Oyun bitti', 'Yeni tur için sıfırlayın.', 'warning');
        } else if (currentPlayer === playerSymbol) {
            setStatus('Senin sıran', 'X olarak hamleni yap.', 'success');
            startMoveTimer();
        } else {
            setStatus('Bilgisayar düşünüyor', 'Hazır ol!', 'info');
            stopMoveTimer();
        }

        updateBoardInteractivity();
        return;
    }

    if (mode === 'local') {
        if (!gameActive) {
            setStatus('Oyun bitti', 'Yeni tur için sıfırlayın.', 'warning');
            stopMoveTimer();
        } else {
            setStatus(`Oyuncu ${currentPlayer}`, 'Hamlenizi seçin.', 'info');
            // Start timer in local mode too
            startMoveTimer();
        }

        updateBoardInteractivity();
        return;
    }

    setStatus('Hazır', 'Bir oyun modu seçin.', 'info');
    updateBoardInteractivity();
};

const placeMark = (cell, player) => {
    cell.textContent = player;
    cell.classList.add(player === 'X' ? 'x-cell' : 'o-cell');
};

const isDraw = () => {
    return Array.from(cells).every(cell => cell.textContent !== '');
};

const getWinningPattern = (player) => {
    for (const pattern of winPatterns) {
        const [a, b, c] = pattern;
        if (
            cells[a].textContent === player &&
            cells[b].textContent === player &&
            cells[c].textContent === player
        ) {
            return pattern;
        }
    }
    return null;
};

const highlightWinningCells = (pattern) => {
    pattern.forEach(index => {
        cells[index].classList.add('cell--win');
    });
};

const finishGame = (winner) => {
    let label;
    let meta = '';
    let variant = 'success';

    if (winner) {
        if (mode === 'ai') {
            label = winner === playerSymbol ? 'Kazandın!' : 'Bilgisayar kazandı';
            meta = winner === playerSymbol ? 'Harika hamleler!' : 'Bir daha dene!';
        } else if (mode === 'network') {
            label = winner === playerSymbol ? 'Kazandın!' : 'Rakip kazandı';
            meta = winner === playerSymbol ? 'Skor sana yazıldı.' : 'Sonraki turda telafi et!';
        } else {
            label = `Oyuncu ${winner} kazandı`;
            meta = 'Kazanan hamleyi kutlayın!';
        }
    } else {
        label = 'Berabere';
        meta = 'Kimse tahtayı ele geçiremedi.';
        variant = 'warning';
    }

    setStatus(label, meta, variant);
    gameActive = false;
    stopMoveTimer();
    updateBoardInteractivity();
    
    // Stop recording and capture final frame
    captureGameFrame();
    stopGifRecording();
};

const checkGameOver = (player) => {
    const winningPattern = getWinningPattern(player);

    if (winningPattern) {
        highlightWinningCells(winningPattern);
        finishGame(player);
        return true;
    }

    if (isDraw()) {
        finishGame(null);
        return true;
    }

    return false;
};

const findLineMove = (symbol) => {
    for (const [a, b, c] of winPatterns) {
        const line = [a, b, c];
        const marks = line.map(index => cells[index].textContent);
        const emptyIndex = line.find(index => cells[index].textContent === '');
        const sameSymbolCount = marks.filter(mark => mark === symbol).length;

        if (emptyIndex !== undefined && sameSymbolCount === 2) {
            return emptyIndex;
        }
    }
    return null;
};

const pickRandom = (indices) => {
    const randomIndex = Math.floor(Math.random() * indices.length);
    return indices[randomIndex];
};

// ===== AI SYSTEM WITH DIFFICULTY LEVELS =====

// Get board state as array
const getBoardState = () => {
    return Array.from(cells).map(cell => cell.textContent || '');
};

// Check if player won with given board state
const checkWinWithState = (board, player) => {
    for (const [a, b, c] of winPatterns) {
        if (board[a] === player && board[b] === player && board[c] === player) {
            return true;
        }
    }
    return false;
};

// Minimax algorithm for impossible/hard difficulty
const minimax = (board, depth, isMaximizing, alpha = -Infinity, beta = Infinity) => {
    const aiPlayer = 'O';
    const humanPlayer = 'X';
    
    // Terminal states
    if (checkWinWithState(board, aiPlayer)) {
        return 10 - depth;
    }
    if (checkWinWithState(board, humanPlayer)) {
        return depth - 10;
    }
    if (board.every(cell => cell !== '')) {
        return 0;
    }
    
    if (isMaximizing) {
        let maxScore = -Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === '') {
                board[i] = aiPlayer;
                const score = minimax(board, depth + 1, false, alpha, beta);
                board[i] = '';
                maxScore = Math.max(maxScore, score);
                alpha = Math.max(alpha, score);
                if (beta <= alpha) break; // Alpha-beta pruning
            }
        }
        return maxScore;
    } else {
        let minScore = Infinity;
        for (let i = 0; i < board.length; i++) {
            if (board[i] === '') {
                board[i] = humanPlayer;
                const score = minimax(board, depth + 1, true, alpha, beta);
                board[i] = '';
                minScore = Math.min(minScore, score);
                beta = Math.min(beta, score);
                if (beta <= alpha) break; // Alpha-beta pruning
            }
        }
        return minScore;
    }
};

// Find best move using minimax
const findBestMove = (board) => {
    let bestScore = -Infinity;
    let bestMove = -1;
    
    for (let i = 0; i < board.length; i++) {
        if (board[i] === '') {
            board[i] = 'O';
            const score = minimax(board, 0, false);
            board[i] = '';
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    
    return bestMove;
};

// Easy AI: Random moves with occasional mistakes
const getEasyMove = (board) => {
    const availableCells = board
        .map((cell, index) => cell === '' ? index : -1)
        .filter(index => index !== -1);
    
    if (availableCells.length === 0) return null;
    
    // 30% chance to make a strategic move
    if (Math.random() < 0.3) {
        // Try to win
        const winMove = findLineMove('O');
        if (winMove !== null) return winMove;
        
        // Try to block
        const blockMove = findLineMove('X');
        if (blockMove !== null && Math.random() < 0.5) return blockMove;
    }
    
    // Otherwise random move
    return pickRandom(availableCells);
};

// Normal AI: Strategic defense and offense
const getNormalMove = (board) => {
    // 1. Try to win
    const winMove = findLineMove('O');
    if (winMove !== null) return winMove;
    
    // 2. Block opponent's winning move
    const blockMove = findLineMove('X');
    if (blockMove !== null) return blockMove;
    
    // 3. Take center if available
    if (board[4] === '') return 4;
    
    // 4. Take corners with priority
    const corners = [0, 2, 6, 8].filter(i => board[i] === '');
    if (corners.length > 0) {
        // Smart corner selection based on opponent's position
        const opponentCorners = [0, 2, 6, 8].filter(i => board[i] === 'X');
        if (opponentCorners.length > 0) {
            // Take opposite corner if available
            const oppositeMap = { 0: 8, 2: 6, 6: 2, 8: 0 };
            const oppositeCorner = oppositeMap[opponentCorners[0]];
            if (board[oppositeCorner] === '') return oppositeCorner;
        }
        return pickRandom(corners);
    }
    
    // 5. Take any edge
    const edges = [1, 3, 5, 7].filter(i => board[i] === '');
    if (edges.length > 0) return pickRandom(edges);
    
    // 6. Take any available
    const available = board.map((cell, i) => cell === '' ? i : -1).filter(i => i !== -1);
    return available.length > 0 ? pickRandom(available) : null;
};

// Hard AI: Uses minimax with some randomness
const getHardMove = (board) => {
    // 90% chance to use minimax, 10% chance to be human-like
    if (Math.random() < 0.9) {
        return findBestMove(board);
    } else {
        return getNormalMove(board);
    }
};

// Impossible AI: Perfect play using minimax
const getImpossibleMove = (board) => {
    return findBestMove(board);
};

// Main AI move decision based on difficulty
const getAIMove = (difficulty) => {
    const board = getBoardState();
    
    switch (difficulty) {
        case 'easy':
            return getEasyMove(board);
        case 'normal':
            return getNormalMove(board);
        case 'hard':
            return getHardMove(board);
        case 'impossible':
            return getImpossibleMove(board);
        default:
            return getNormalMove(board);
    }
};

// ===== END AI SYSTEM =====

const performMove = (index, symbol, { emit = false } = {}) => {
    const targetCell = cells[index];
    if (!targetCell || targetCell.textContent) {
        return;
    }

    placeMark(targetCell, symbol);
    stopMoveTimer();
    
    // Capture frame after each move
    captureGameFrame();

    if (emit && networkGameId) {
        socket.emit('playerMove', { gameId: networkGameId, index, symbol });
    }

    if (checkGameOver(symbol)) {
        return;
    }

    currentPlayer = symbol === 'X' ? 'O' : 'X';
    setModeInfo();
    updateStatusForTurn();
};

const makeComputerMove = () => {
    computerMoveTimeout = null;

    if (!gameActive || mode !== 'ai' || currentPlayer !== 'O') {
        return;
    }

    // Use the new AI system based on difficulty
    const moveIndex = getAIMove(aiDifficulty);

    if (moveIndex === null || moveIndex === undefined) {
        return;
    }

    performMove(moveIndex, 'O');
};

const resetGameState = () => {
    resetBoard();
    currentPlayer = 'X';
    gameActive = mode === 'network' ? networkReady : true;

    if (mode === 'ai') {
        playerSymbol = 'X';
    }

    setModeInfo();
    updateStatusForTurn();

    if (mode === 'network' && networkReady) {
        showToast('Tahta sıfırlandı', 'info');
    }
    
    // Hide GIF button and restart recording
    toggleElement(exportGifButton, false);
    startGifRecording();
};

const clearUrlParams = () => {
    history.replaceState({}, '', window.location.pathname);
};

const leaveNetworkGame = (notifyServer = true) => {
    if (notifyServer && networkGameId) {
        socket.emit('leaveGame', { gameId: networkGameId });
    }

    networkGameId = null;
    networkReady = false;
    isNetworkHost = false;

    mode = null;
    playerSymbol = 'X';
    currentPlayer = 'X';
    gameActive = false;

    clearUrlParams();
    resetBoard();
    showMenu();
    setStatus('Hazır', 'Bir oyun modu seçin.', 'info');
    
    // Hide GIF button and stop recording
    toggleElement(exportGifButton, false);
    isRecording = false;
    gameFrames = [];
};

const handleCellClick = (event) => {
    const cell = event.currentTarget;
    const index = Number(cell.dataset.index);

    if (!gameActive || cell.textContent) {
        return;
    }

    if (mode === 'ai' && currentPlayer !== playerSymbol) {
        return;
    }

    if (mode === 'network' && (!networkReady || currentPlayer !== playerSymbol)) {
        return;
    }

    performMove(index, currentPlayer, { emit: mode === 'network' });

    if (mode === 'ai' && gameActive && currentPlayer === 'O') {
        updateStatusForTurn();
        computerMoveTimeout = setTimeout(makeComputerMove, 450);
    }
};

cells.forEach(cell => {
    cell.addEventListener('click', handleCellClick);
});

resetButton.addEventListener('click', () => {
    if (mode === 'network' && networkGameId) {
        socket.emit('resetGame', { gameId: networkGameId });
    }

    resetGameState();
});

backButton.addEventListener('click', () => {
    cancelComputerMove();

    if (mode === 'network') {
        leaveNetworkGame(true);
        return;
    }

    mode = null;
    playerSymbol = 'X';
    currentPlayer = 'X';
    gameActive = false;
    aiDifficulty = 'normal';
    resetBoard();
    clearUrlParams();
    showMenu();
    setStatus('Hazır', 'Bir oyun modu seçin.', 'info');
    
    // Hide GIF button and stop recording
    toggleElement(exportGifButton, false);
    isRecording = false;
    gameFrames = [];
});

exportGifButton.addEventListener('click', () => {
    generateGif();
});

const startLocalGame = () => {
    mode = 'local';
    playerSymbol = 'X';
    showGameUI();
    toggleElement(networkInfo, false);
    resetGameState();
    showToast('Yerel oyun hazır!', 'success');
};

const startAIGame = (difficulty = 'normal') => {
    mode = 'ai';
    playerSymbol = 'X';
    aiDifficulty = difficulty;
    showGameUI();
    toggleElement(networkInfo, false);
    toggleElement(difficultySelector, false);
    resetGameState();
    
    const difficultyNames = {
        'easy': 'Kolay',
        'normal': 'Normal',
        'hard': 'Zor',
        'impossible': 'İmkansız'
    };
    
    showToast(`${difficultyNames[difficulty]} zorlukta oynuyorsun!`, 'info');
};

const setupNetworkHost = (gameId) => {
    mode = 'network';
    networkGameId = gameId;
    isNetworkHost = true;
    networkReady = false;
    playerSymbol = 'X';
    currentPlayer = 'X';
    showGameUI();
    toggleElement(networkInfo, true);
    resetBoard();
    gameActive = false;
    const shareLink = `${window.location.origin}?game=${gameId}`;
    networkLinkElement.textContent = shareLink;
    setStatus('Rakip bekleniyor', 'Linki paylaş ve katılmasını bekle.', 'warning');
    showToast('Davet linki oluşturuldu.', 'success');
    setModeInfo();
};

const setupNetworkJoiner = (gameId) => {
    mode = 'network';
    networkGameId = gameId;
    isNetworkHost = false;
    networkReady = false;
    playerSymbol = 'O';
    currentPlayer = 'X';
    showGameUI();
    toggleElement(networkInfo, false);
    resetBoard();
    gameActive = false;
    setStatus('Oyuna bağlanıyor', 'Lütfen bekleyin...', 'warning');
    setModeInfo();
};

const createNetworkGame = () => {
    const gameId = generateGameId();

    setupNetworkHost(gameId);
    socket.emit('createGame', { gameId });
    history.replaceState({}, '', `${window.location.pathname}?game=${gameId}&host=1`);
};

const resumeNetworkHostFromUrl = (gameId) => {
    setupNetworkHost(gameId);
    socket.emit('createGame', { gameId });
};

const joinNetworkGame = (gameId) => {
    setupNetworkJoiner(gameId);
    socket.emit('joinGame', { gameId });
};

copyLinkButton.addEventListener('click', async () => {
    const linkText = networkLinkElement.textContent;
    if (!linkText) {
        return;
    }

    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(linkText);
            copyLinkButton.textContent = 'Kopyalandı!';
            showToast('Davet linki panoya kopyalandı.', 'success');
            setTimeout(() => {
                copyLinkButton.textContent = 'Linki kopyala';
            }, 1500);
        } else {
            const tempInput = document.createElement('input');
            tempInput.value = linkText;
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);
            showToast('Davet linki panoya kopyalandı.', 'success');
        }
    } catch (error) {
        console.error('Copy failed', error);
        alert('Kopyalama başarısız oldu. Lütfen linki manuel olarak kopyalayın.');
    }
});

startButton.addEventListener('click', () => {
    startLocalGame();
});

startButtonAI.addEventListener('click', () => {
    showDifficultySelector();
});

// Difficulty button listeners
difficultyButtons.forEach(button => {
    button.addEventListener('click', () => {
        const difficulty = button.dataset.difficulty;
        startAIGame(difficulty);
    });
});

backToDifficulty.addEventListener('click', () => {
    showMenu();
});

networkButton.addEventListener('click', () => {
    createNetworkGame();
});

socket.on('gameCreated', ({ symbol }) => {
    if (mode !== 'network' || !isNetworkHost) {
        return;
    }

    playerSymbol = symbol || 'X';
    setModeInfo();
});

socket.on('gameJoined', ({ symbol }) => {
    if (mode !== 'network') {
        return;
    }

    playerSymbol = symbol || 'O';
    networkReady = true;
    gameActive = true;
    resetBoard();
    currentPlayer = 'X';
    setModeInfo();
    updateStatusForTurn();
    showToast('Rakibe bağlandın. Oyun başlasın!', 'success');
});

socket.on('opponentJoined', () => {
    if (mode !== 'network' || !isNetworkHost) {
        return;
    }

    networkReady = true;
    gameActive = true;
    resetBoard();
    currentPlayer = 'X';
    toggleElement(networkInfo, false);
    setModeInfo();
    setStatus('Rakip bağlandı', 'Sıran sende (X).', 'success');
    showToast('Rakibin katıldı. Hamleni yap!', 'success');
    setTimeout(() => {
        updateStatusForTurn();
    }, 1200);
});

socket.on('playerMove', ({ index, symbol }) => {
    if (mode !== 'network' || symbol === undefined) {
        return;
    }

    performMove(index, symbol);
});

socket.on('resetGame', () => {
    if (mode !== 'network') {
        return;
    }

    resetGameState();
});

socket.on('opponentLeft', () => {
    if (mode !== 'network') {
        return;
    }

    resetBoard();
    gameActive = false;
    networkReady = false;
    currentPlayer = 'X';

    if (isNetworkHost) {
        setStatus('Rakip ayrıldı', 'Yeni bir davet paylaşabilirsin.', 'warning');
        toggleElement(networkInfo, true);
        showToast('Rakip oyundan ayrıldı.', 'warning');
    } else {
        setStatus('Rakip oyundan ayrıldı', 'Ana menüden yeni oyun seç.', 'warning');
        toggleElement(networkInfo, false);
        showToast('Rakip oyundan ayrıldı.', 'warning');
    }

    updateBoardInteractivity();
});

socket.on('networkError', ({ message }) => {
    alert(message || 'Beklenmedik bir hata oluştu.');

    if (mode === 'network') {
        leaveNetworkGame(false);
    }
});

const hydrateFromUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const gameId = params.get('game');
    const hostFlag = params.get('host') === '1';

    if (!gameId) {
        return;
    }

    if (hostFlag) {
        resumeNetworkHostFromUrl(gameId);
    } else {
        joinNetworkGame(gameId);
    }
};

hydrateFromUrl();

updateStatusForTurn();
