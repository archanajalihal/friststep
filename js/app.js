/**
 * HackMate - Functional Logic
 */

// --- State Management ---
let state = {
    timer: {
        startTime: Date.now(),
        duration: 24 * 60 * 60 * 1000, // 24 hours in ms
        endTime: Date.now() + (24 * 60 * 60 * 1000)
    },
    team: [],
    tasks: [],
    idea: {
        problem: '',
        solution: ''
    },
    pitch: {
        problem: '',
        solution: '',
        tech: '',
        impact: ''
    }
};

// Required skills for a complete team
const REQUIRED_SKILLS = [
    'Frontend', 'Backend', 'UI/UX', 'Presentation'
];

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    initNavigation();
    initTimer();
    initTeam();
    initIdea();
    initTasks();
    initPitch();
    updateUI();
});

// --- Local Storage ---
function saveState() {
    localStorage.setItem('hackMateState', JSON.stringify(state));
}

function loadState() {
    const saved = localStorage.getItem('hackMateState');
    if (saved) {
        state = JSON.parse(saved);
        // Ensure timer continues from where it was or reset if expired
        if (state.timer.endTime < Date.now()) {
            state.timer.endTime = Date.now() + (24 * 60 * 60 * 1000);
        }
    }
}

// --- Navigation ---
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    const sectionTitle = document.getElementById('section-title');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.dataset.section;
            
            // UI Update
            navItems.forEach(ni => ni.classList.remove('active'));
            item.classList.add('active');
            
            sections.forEach(sec => {
                sec.classList.remove('active');
                if (sec.id === target) {
                    sec.classList.add('active');
                }
            });

            sectionTitle.textContent = item.querySelector('.nav-label').textContent;
        });
    });
}

// --- Timer Logic ---
function initTimer() {
    function updateTimerDisplay() {
        const now = Date.now();
        const diff = state.timer.endTime - now;

        if (diff <= 0) {
            document.querySelectorAll('.timer-value, #dashboard-timer').forEach(el => el.textContent = "00:00:00");
            return;
        }

        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);

        const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        
        document.getElementById('global-timer').querySelector('.timer-value').textContent = timeStr;
        document.getElementById('dashboard-timer').textContent = timeStr;
    }

    setInterval(updateTimerDisplay, 1000);
    updateTimerDisplay();
}

// --- Team Management ---
function initTeam() {
    const teamForm = document.getElementById('team-form');
    teamForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('member-name').value;
        const skill = document.getElementById('member-skill').value;

        if (name && skill) {
            state.team.push({ id: Date.now(), name, skill });
            teamForm.reset();
            saveState();
            updateTeamUI();
            updateTaskAssigneeOptions();
        }
    });
}

function updateTeamUI() {
    const teamList = document.getElementById('team-list');
    const missingSkillsContainer = document.getElementById('missing-skills');
    const teamSizeCount = document.getElementById('team-size-count');

    teamSizeCount.textContent = state.team.length;

    if (state.team.length === 0) {
        teamList.innerHTML = '<div class="empty-state">No members added yet.</div>';
    } else {
        teamList.innerHTML = state.team.map(member => `
            <div class="team-member-card">
                <span class="member-name">${member.name}</span>
                <span class="member-skill">${member.skill}</span>
                <button class="remove-member" onclick="removeMember(${member.id})">✕</button>
            </div>
        `).join('');
    }

    // Skill Gap Analysis
    const existingSkills = state.team.map(m => m.skill);
    const missing = REQUIRED_SKILLS.filter(s => !existingSkills.includes(s) && !existingSkills.includes('Fullstack'));

    if (missing.length === 0) {
        missingSkillsContainer.innerHTML = '<span class="skill-tag" style="color: var(--success); background: rgba(34, 197, 94, 0.1);">All core roles filled! 🚀</span>';
    } else {
        missingSkillsContainer.innerHTML = missing.map(s => `
            <span class="skill-tag missing">Need ${s}</span>
        `).join('');
    }
}

function removeMember(id) {
    state.team = state.team.filter(m => m.id !== id);
    saveState();
    updateTeamUI();
    updateTaskAssigneeOptions();
}

// --- Idea Logic ---
function initIdea() {
    const analyzeBtn = document.getElementById('analyze-idea');
    const problemInput = document.getElementById('problem-stmt');
    const solutionInput = document.getElementById('solution-idea');
    const analysisBox = document.getElementById('idea-analysis-box');

    // Load saved values
    problemInput.value = state.idea.problem;
    solutionInput.value = state.idea.solution;

    analyzeBtn.addEventListener('click', () => {
        const problem = problemInput.value.trim();
        const solution = solutionInput.value.trim();
        
        state.idea.problem = problem;
        state.idea.solution = solution;
        saveState();

        if (!problem || !solution) {
            alert('Please fill in both fields.');
            return;
        }

        // Simple Rule-based Logic
        let complexity = 'Low';
        let reduction = 'Looks solid! Focus on the core user flow.';

        const length = (problem + solution).length;
        if (length > 200) {
            complexity = 'High';
            reduction = 'The scope seems broad for a weekend. Cut down feature fluff and focus on the "Aha!" moment.';
        } else if (length > 100) {
            complexity = 'Medium';
            reduction = 'Good scope. Ensure you have a working demo before polishing UI.';
        }

        analysisBox.style.display = 'block';
        const badge = document.getElementById('complexity-badge');
        badge.textContent = complexity;
        badge.className = `badge ${complexity.toLowerCase()}`;
        document.getElementById('scope-reduction-text').textContent = reduction;
    });
}

// --- Task Board Logic ---
function initTasks() {
    const addTaskBtn = document.getElementById('add-task-btn');
    const modal = document.getElementById('task-modal');
    const closeModal = document.getElementById('close-modal');
    const taskForm = document.getElementById('task-form');

    addTaskBtn.addEventListener('click', () => {
        updateTaskAssigneeOptions();
        modal.classList.add('active');
    });

    closeModal.addEventListener('click', () => modal.classList.remove('active'));

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('task-title').value;
        const assignee = document.getElementById('task-assignee').value;

        if (title) {
            state.tasks.push({
                id: Date.now(),
                title,
                assignee,
                status: 'todo'
            });
            taskForm.reset();
            modal.classList.remove('active');
            saveState();
            updateTasksUI();
            updateDashboardStats();
        }
    });
}

function updateTaskAssigneeOptions() {
    const select = document.getElementById('task-assignee');
    const options = state.team.map(m => `<option value="${m.name}">${m.name}</option>`);
    select.innerHTML = '<option value="Unassigned">Unassigned</option>' + options.join('');
}

function updateTasksUI() {
    const cols = {
        todo: document.getElementById('list-todo'),
        inprogress: document.getElementById('list-inprogress'),
        completed: document.getElementById('list-completed')
    };

    const counts = {
        todo: document.getElementById('count-todo'),
        inprogress: document.getElementById('count-inprogress'),
        completed: document.getElementById('count-completed')
    };

    // Clear
    Object.values(cols).forEach(el => el.innerHTML = '');

    // Render
    state.tasks.forEach(task => {
        const taskEl = document.createElement('div');
        taskEl.className = 'task-item';
        taskEl.innerHTML = `
            <h4>${task.title}</h4>
            <div class="task-footer">
                <span class="task-assignee">👤 ${task.assignee}</span>
                <div class="task-actions">
                    ${task.status !== 'todo' ? `<button class="task-action-btn" title="Move Back" onclick="moveTask(${task.id}, 'back')">◀</button>` : ''}
                    ${task.status !== 'completed' ? `<button class="task-action-btn" title="Move Forward" onclick="moveTask(${task.id}, 'forward')">▶</button>` : ''}
                    <button class="task-action-btn" title="Delete" onclick="deleteTask(${task.id})">🗑️</button>
                </div>
            </div>
        `;
        cols[task.status].appendChild(taskEl);
    });

    // Update counts
    ['todo', 'inprogress', 'completed'].forEach(status => {
        counts[status].textContent = state.tasks.filter(t => t.status === status).length;
    });
}

function moveTask(id, direction) {
    const task = state.tasks.find(t => t.id === id);
    const statuses = ['todo', 'inprogress', 'completed'];
    let currentIndex = statuses.indexOf(task.status);

    if (direction === 'forward' && currentIndex < 2) {
        task.status = statuses[currentIndex + 1];
    } else if (direction === 'back' && currentIndex > 0) {
        task.status = statuses[currentIndex - 1];
    }

    saveState();
    updateTasksUI();
    updateDashboardStats();
}

function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveState();
    updateTasksUI();
    updateDashboardStats();
}

// --- Pitch Builder Logic ---
function initPitch() {
    const generateBtn = document.getElementById('generate-pitch');
    const copyBtn = document.getElementById('copy-pitch');

    // Populate inputs from state if they exist
    document.getElementById('p-problem').value = state.pitch.problem || '';
    document.getElementById('p-solution').value = state.pitch.solution || '';
    document.getElementById('p-tech').value = state.pitch.tech || '';
    document.getElementById('p-impact').value = state.pitch.impact || '';

    generateBtn.addEventListener('click', () => {
        const problem = document.getElementById('p-problem').value.trim();
        const solution = document.getElementById('p-solution').value.trim();
        const tech = document.getElementById('p-tech').value.trim();
        const impact = document.getElementById('p-impact').value.trim();

        state.pitch = { problem, solution, tech, impact };
        saveState();

        if (!problem || !solution || !tech || !impact) {
            alert('Please fill in all pitch fields.');
            return;
        }

        const pitchText = `
"Hi everyone, we are Team HackMate.

Did you know that ${problem.toLowerCase()}? It's a huge barrier for many people.

Our solution is ${solution}. By leveraging ${tech}, we've built a platform that allows users to seamlessly solve this problem.

The impact is clear: ${impact}. We believe this has the potential to scale and truly make a difference. 

Thank you, and we're ready for your questions!"
        `.trim();

        const outputCard = document.getElementById('pitch-output-card');
        const textField = document.getElementById('pitch-text');
        
        textField.textContent = pitchText;
        outputCard.style.display = 'block';
    });

    copyBtn.addEventListener('click', () => {
        const text = document.getElementById('pitch-text').textContent;
        navigator.clipboard.writeText(text).then(() => {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            setTimeout(() => copyBtn.textContent = originalText, 2000);
        });
    });
}

// --- Dashboard & Global UI Updates ---
function updateUI() {
    updateTeamUI();
    updateTasksUI();
    updateDashboardStats();
}

function updateDashboardStats() {
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(t => t.status === 'completed').length;
    const progress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    document.getElementById('progress-percent').textContent = `${progress}%`;
    document.getElementById('tasks-done').textContent = `${completedTasks}/${totalTasks}`;
}

// Global functions for inline handlers
window.removeMember = removeMember;
window.moveTask = moveTask;
window.deleteTask = deleteTask;
