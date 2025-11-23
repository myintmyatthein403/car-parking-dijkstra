/**
 * Main Application Controller
 * Handles UI interactions and canvas rendering
 */
class ParkingApp {
    constructor() {
        this.parkingLot = new ParkingLot(15, 20);
        this.canvas = document.getElementById('parkingCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.cellSize = 30;
        this.carIdCounter = 1;
        this.animations = new Map();
        this.algorithmSteps = null;
        this.currentStepIndex = 0;
        this.algorithmAnimation = null;
        this.visitedNodes = new Set();
        this.currentVisitingNode = null;

        this.setupCanvas();
        this.setupEventListeners();
        this.updateStats();
        this.draw();
    }

    setupCanvas() {
        const container = this.canvas.parentElement;
        const padding = 40;
        const maxWidth = container.clientWidth - padding;
        const maxHeight = 600;

        // Calculate cell size to fit canvas
        const cellSizeByWidth = Math.floor(maxWidth / this.parkingLot.cols);
        const cellSizeByHeight = Math.floor(maxHeight / this.parkingLot.rows);
        this.cellSize = Math.min(cellSizeByWidth, cellSizeByHeight, 30);

        this.canvas.width = this.parkingLot.cols * this.cellSize;
        this.canvas.height = this.parkingLot.rows * this.cellSize;
    }

    setupEventListeners() {
        document.getElementById('parkCarBtn').addEventListener('click', () => {
            this.parkNewCar();
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetParkingLot();
        });

        document.getElementById('clearCarsBtn').addEventListener('click', () => {
            this.clearAllCars();
        });

        document.getElementById('playVizBtn').addEventListener('click', () => {
            this.playAlgorithmAnimation();
        });

        document.getElementById('resetVizBtn').addEventListener('click', () => {
            this.resetAlgorithmVisualization();
        });

        document.getElementById('stepVizBtn').addEventListener('click', () => {
            this.stepAlgorithmForward();
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.draw();
        });
    }

    parkNewCar() {
        if (this.parkingLot.getAvailableSpotsCount() === 0) {
            alert('No available parking spots!');
            return;
        }

        const result = this.parkingLot.parkCar(this.carIdCounter++, 0, true);
        
        if (result.success) {
            this.updateStats();
            this.setupAlgorithmVisualization(result.car.algorithmSteps, result.unreachableSpots);
            this.animateCar(result.car);
            this.draw();
        } else {
            alert(result.message);
            if (result.unreachableSpots && result.unreachableSpots.length > 0) {
                this.showUnreachableSpots(result.unreachableSpots);
            }
        }
    }

    animateCar(car) {
        if (car.path.length === 0) return;

        let pathIndex = 0;
        car.pathIndex = 0;
        
        const animationId = setInterval(() => {
            if (pathIndex < car.path.length) {
                car.currentPosition = car.path[pathIndex];
                car.pathIndex = pathIndex;
                pathIndex++;
                this.draw();
            } else {
                clearInterval(animationId);
                this.animations.delete(car.id);
                // Ensure car is at final position
                if (car.path.length > 0) {
                    car.currentPosition = car.path[car.path.length - 1];
                    car.pathIndex = car.path.length - 1;
                    this.draw();
                }
            }
        }, 200); // Animation speed - slightly slower for better visibility

        this.animations.set(car.id, animationId);
    }

    resetParkingLot() {
        this.parkingLot = new ParkingLot(15, 20);
        this.carIdCounter = 1;
        this.animations.forEach(id => clearInterval(id));
        this.animations.clear();
        this.resetAlgorithmVisualization();
        this.setupCanvas();
        this.updateStats();
        this.draw();
    }

    clearAllCars() {
        this.parkingLot.cars = [];
        this.parkingLot.parkingSpots.forEach(spot => {
            spot.occupied = false;
        });
        this.animations.forEach(id => clearInterval(id));
        this.animations.clear();
        this.resetAlgorithmVisualization();
        this.updateStats();
        this.draw();
    }

    setupAlgorithmVisualization(steps, unreachableSpots = []) {
        this.algorithmSteps = steps;
        this.currentStepIndex = 0;
        this.visitedNodes.clear();
        this.currentVisitingNode = null;

        if (steps && Array.isArray(steps) && steps.length > 0) {
            document.getElementById('playVizBtn').disabled = false;
            document.getElementById('resetVizBtn').disabled = false;
            document.getElementById('stepVizBtn').disabled = false;
            document.getElementById('vizStatus').textContent = 'Algorithm ready - Click Play or Step Forward';
            this.renderAlgorithmSteps();
        } else {
            document.getElementById('playVizBtn').disabled = true;
            document.getElementById('resetVizBtn').disabled = true;
            document.getElementById('stepVizBtn').disabled = true;
            document.getElementById('vizStatus').textContent = 'No algorithm data available';
        }

        if (unreachableSpots && unreachableSpots.length > 0) {
            this.showUnreachableSpots(unreachableSpots);
        } else {
            document.getElementById('unreachableInfo').style.display = 'none';
        }
    }

    showUnreachableSpots(unreachableSpots) {
        const container = document.getElementById('unreachableSpots');
        container.innerHTML = '';
        
        unreachableSpots.forEach(spot => {
            const div = document.createElement('div');
            div.className = 'unreachable-spot';
            div.textContent = `Spot at (${spot.row}, ${spot.col}) - No path from entry point`;
            container.appendChild(div);
        });
        
        document.getElementById('unreachableInfo').style.display = 'block';
    }

    resetAlgorithmVisualization() {
        if (this.algorithmAnimation) {
            clearInterval(this.algorithmAnimation);
            this.algorithmAnimation = null;
        }
        this.algorithmSteps = null;
        this.currentStepIndex = 0;
        this.visitedNodes.clear();
        this.currentVisitingNode = null;
        
        document.getElementById('playVizBtn').disabled = true;
        document.getElementById('resetVizBtn').disabled = true;
        document.getElementById('stepVizBtn').disabled = true;
        document.getElementById('vizStatus').textContent = 'No algorithm running';
        document.getElementById('vizStep').textContent = '0';
        document.getElementById('vizVisited').textContent = '0';
        document.getElementById('vizDistance').textContent = '-';
        document.getElementById('vizSteps').innerHTML = '';
        document.getElementById('unreachableInfo').style.display = 'none';
        
        this.draw();
    }

    playAlgorithmAnimation() {
        if (!this.algorithmSteps || this.algorithmSteps.length === 0) return;

        if (this.algorithmAnimation) {
            clearInterval(this.algorithmAnimation);
        }

        this.currentStepIndex = 0;
        this.visitedNodes.clear();
        this.currentVisitingNode = null;

        this.algorithmAnimation = setInterval(() => {
            if (this.currentStepIndex < this.algorithmSteps.length) {
                this.stepAlgorithmForward();
            } else {
                clearInterval(this.algorithmAnimation);
                this.algorithmAnimation = null;
                document.getElementById('vizStatus').textContent = 'Algorithm completed!';
            }
        }, 300);
    }

    stepAlgorithmForward() {
        if (!this.algorithmSteps || this.currentStepIndex >= this.algorithmSteps.length) {
            if (this.currentStepIndex >= this.algorithmSteps.length) {
                document.getElementById('vizStatus').textContent = 'Algorithm completed!';
            }
            return;
        }

        const step = this.algorithmSteps[this.currentStepIndex];
        
        if (step.action === 'visit') {
            const key = `${step.current.row},${step.current.col}`;
            this.visitedNodes.add(key);
            this.currentVisitingNode = step.current;
            
            document.getElementById('vizStep').textContent = step.step;
            document.getElementById('vizVisited').textContent = step.visited ? step.visited.length + 1 : this.visitedNodes.size;
            document.getElementById('vizDistance').textContent = step.distance;
            document.getElementById('vizStatus').textContent = `Visiting node (${step.current.row}, ${step.current.col})`;
        } else if (step.action === 'update') {
            document.getElementById('vizStatus').textContent = `Updating ${step.updatedNeighbors.length} neighbor distance(s)`;
            // Don't update visited count for update steps
        } else if (step.action === 'complete') {
            document.getElementById('vizStatus').textContent = 'Path found!';
            document.getElementById('vizDistance').textContent = step.distance;
            document.getElementById('vizVisited').textContent = this.visitedNodes.size;
            this.currentVisitingNode = null;
        }

        this.currentStepIndex++;
        this.renderAlgorithmSteps();
        this.draw();
    }

    renderAlgorithmSteps() {
        const container = document.getElementById('vizSteps');
        container.innerHTML = '';

        if (!this.algorithmSteps) return;

        this.algorithmSteps.forEach((step, index) => {
            const stepDiv = document.createElement('div');
            stepDiv.className = 'step-item';
            
            if (index < this.currentStepIndex) {
                stepDiv.classList.add('completed');
            } else if (index === this.currentStepIndex) {
                stepDiv.classList.add('active');
            }

            let content = '';
            if (step.action === 'visit') {
                const visitedCount = step.visited ? step.visited.length + 1 : 1;
                content = `
                    <div class="step-item-header">Step ${step.step}: Visit Node</div>
                    <div class="step-item-detail">
                        Visiting: (${step.current.row}, ${step.current.col})<br>
                        Distance: ${step.distance}<br>
                        Total visited: ${visitedCount}
                    </div>
                `;
            } else if (step.action === 'update') {
                const neighborCount = step.updatedNeighbors ? step.updatedNeighbors.length : 0;
                content = `
                    <div class="step-item-header">Step ${step.step}: Update Neighbors</div>
                    <div class="step-item-detail">
                        Updated ${neighborCount} neighbor(s)
                    </div>
                `;
            } else if (step.action === 'complete') {
                const pathLength = step.path ? step.path.length : 0;
                content = `
                    <div class="step-item-header">✓ Path Found!</div>
                    <div class="step-item-detail">
                        Total distance: ${step.distance}<br>
                        Path length: ${pathLength} steps
                    </div>
                `;
            }

            stepDiv.innerHTML = content;
            container.appendChild(stepDiv);
        });

        // Scroll to active step
        const activeStep = container.querySelector('.active');
        if (activeStep) {
            activeStep.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    updateStats() {
        document.getElementById('availableSpots').textContent = 
            this.parkingLot.getAvailableSpotsCount();
        document.getElementById('totalSpots').textContent = 
            this.parkingLot.getTotalSpotsCount();
        document.getElementById('parkedCars').textContent = 
            this.parkingLot.cars.length;
    }

    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid
        this.drawGrid();
        
        // Draw obstacles
        this.drawObstacles();
        
        // Draw visited nodes (algorithm visualization)
        this.drawVisitedNodes();
        
        // Draw parking spots
        this.drawParkingSpots();
        
        // Draw entry points
        this.drawEntryPoints();
        
        // Draw paths
        this.drawPaths();
        
        // Draw cars
        this.drawCars();
    }

    drawVisitedNodes() {
        // Draw visited nodes with semi-transparent overlay
        this.ctx.fillStyle = 'rgba(0, 123, 255, 0.2)';
        for (const nodeKey of this.visitedNodes) {
            const [row, col] = nodeKey.split(',').map(Number);
            const x = col * this.cellSize;
            const y = row * this.cellSize;
            this.ctx.fillRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);
        }

        // Draw currently visiting node
        if (this.currentVisitingNode) {
            const x = this.currentVisitingNode.col * this.cellSize;
            const y = this.currentVisitingNode.row * this.cellSize;
            this.ctx.fillStyle = 'rgba(40, 167, 69, 0.4)';
            this.ctx.fillRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);
            
            // Draw border
            this.ctx.strokeStyle = '#28a745';
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);
        }
    }

    drawGrid() {
        this.ctx.strokeStyle = '#dee2e6';
        this.ctx.lineWidth = 1;

        for (let row = 0; row <= this.parkingLot.rows; row++) {
            const y = row * this.cellSize;
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }

        for (let col = 0; col <= this.parkingLot.cols; col++) {
            const x = col * this.cellSize;
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
    }

    drawObstacles() {
        for (let row = 0; row < this.parkingLot.rows; row++) {
            for (let col = 0; col < this.parkingLot.cols; col++) {
                if (this.parkingLot.grid[row][col] === 1) {
                    const x = col * this.cellSize;
                    const y = row * this.cellSize;
                    const centerX = x + this.cellSize / 2;
                    const centerY = y + this.cellSize / 2;
                    const size = this.cellSize - 4;

                    // Draw obstacle as a pillar/tree
                    // Base
                    this.ctx.fillStyle = '#495057';
                    this.ctx.strokeStyle = '#343a40';
                    this.ctx.lineWidth = 2;
                    this.ctx.fillRect(x + 2, y + 2, size, size);
                    this.ctx.strokeRect(x + 2, y + 2, size, size);

                    // Add texture/shading
                    this.ctx.fillStyle = '#6c757d';
                    this.ctx.fillRect(x + 4, y + 4, size - 4, size - 4);

                    // Draw a simple tree/pillar icon
                    this.ctx.fillStyle = '#28a745';
                    this.ctx.beginPath();
                    this.ctx.arc(centerX, centerY - 3, 4, 0, Math.PI * 2);
                    this.ctx.fill();
                    
                    // Trunk/pillar base
                    this.ctx.fillStyle = '#8b4513';
                    this.ctx.fillRect(centerX - 2, centerY + 2, 4, 4);
                }
            }
        }
    }

    drawParkingSpots() {
        for (const spot of this.parkingLot.parkingSpots) {
            const x = spot.col * this.cellSize;
            const y = spot.row * this.cellSize;
            const centerX = x + this.cellSize / 2;
            const centerY = y + this.cellSize / 2;

            if (spot.occupied) {
                // Occupied - red with darker shade
                this.ctx.fillStyle = '#dc3545';
                this.ctx.strokeStyle = '#c82333';
            } else {
                // Available - green
                this.ctx.fillStyle = '#28a745';
                this.ctx.strokeStyle = '#1e7e34';
            }

            this.ctx.lineWidth = 2;
            this.ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);
            this.ctx.strokeRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);

            // Draw parking lines (white)
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 1.5;
            this.ctx.beginPath();
            if (spot.direction === 'left') {
                this.ctx.moveTo(x + 2, y + this.cellSize / 2);
                this.ctx.lineTo(x + this.cellSize / 2, y + this.cellSize / 2);
            } else {
                this.ctx.moveTo(x + this.cellSize / 2, y + this.cellSize / 2);
                this.ctx.lineTo(x + this.cellSize - 2, y + this.cellSize / 2);
            }
            this.ctx.stroke();

            // Draw spot number (small, in corner)
            if (!spot.occupied) {
                this.ctx.fillStyle = '#fff';
                this.ctx.font = 'bold 8px Arial';
                this.ctx.textAlign = 'left';
                this.ctx.textBaseline = 'top';
                this.ctx.fillText((spot.id + 1).toString(), x + 4, y + 4);
            }
        }
    }

    drawEntryPoints() {
        this.ctx.fillStyle = '#17a2b8';
        this.ctx.strokeStyle = '#138496';
        this.ctx.lineWidth = 2;

        for (const entry of this.parkingLot.entryPoints) {
            const x = entry.col * this.cellSize;
            const y = entry.row * this.cellSize;
            this.ctx.fillRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);
            this.ctx.strokeRect(x + 1, y + 1, this.cellSize - 2, this.cellSize - 2);

            // Draw "ENTRY" text
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 10px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('ENTRY', x + this.cellSize / 2, y + this.cellSize / 2);
        }
    }

    drawPaths() {
        for (const car of this.parkingLot.cars) {
            if (car.path.length < 2) continue;

            this.ctx.strokeStyle = '#007bff';
            this.ctx.lineWidth = 3;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';

            this.ctx.beginPath();
            const start = car.path[0];
            const startX = start.col * this.cellSize + this.cellSize / 2;
            const startY = start.row * this.cellSize + this.cellSize / 2;
            this.ctx.moveTo(startX, startY);

            for (let i = 1; i < car.path.length; i++) {
                const point = car.path[i];
                const x = point.col * this.cellSize + this.cellSize / 2;
                const y = point.row * this.cellSize + this.cellSize / 2;
                this.ctx.lineTo(x, y);
            }

            this.ctx.stroke();

            // Draw path nodes
            this.ctx.fillStyle = '#007bff';
            for (let i = 1; i < car.path.length - 1; i++) {
                const point = car.path[i];
                const x = point.col * this.cellSize + this.cellSize / 2;
                const y = point.row * this.cellSize + this.cellSize / 2;
                this.ctx.beginPath();
                this.ctx.arc(x, y, 3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }

    drawCars() {
        for (const car of this.parkingLot.cars) {
            const x = car.currentPosition.col * this.cellSize;
            const y = car.currentPosition.row * this.cellSize;
            const centerX = x + this.cellSize / 2;
            const centerY = y + this.cellSize / 2;
            const carWidth = this.cellSize * 0.7;
            const carHeight = this.cellSize * 0.5;

            // Determine car direction based on path
            let angle = 0;
            if (car.path && car.pathIndex > 0 && car.pathIndex < car.path.length) {
                const prev = car.path[car.pathIndex - 1];
                const curr = car.path[car.pathIndex];
                if (prev && curr) {
                    const dx = curr.col - prev.col;
                    const dy = curr.row - prev.row;
                    if (dx !== 0 || dy !== 0) {
                        angle = Math.atan2(dy, dx);
                    }
                }
            }

            // Save context for rotation
            this.ctx.save();
            this.ctx.translate(centerX, centerY);
            this.ctx.rotate(angle);

            // Draw car body (rectangle)
            this.ctx.fillStyle = '#ff6b6b';
            this.ctx.strokeStyle = '#ee5a6f';
            this.ctx.lineWidth = 2;
            this.ctx.fillRect(-carWidth / 2, -carHeight / 2, carWidth, carHeight);
            this.ctx.strokeRect(-carWidth / 2, -carHeight / 2, carWidth, carHeight);

            // Draw car windows
            this.ctx.fillStyle = '#4ecdc4';
            this.ctx.fillRect(-carWidth / 2 + 3, -carHeight / 2 + 3, carWidth * 0.3, carHeight * 0.4);
            this.ctx.fillRect(carWidth / 2 - carWidth * 0.3 - 3, -carHeight / 2 + 3, carWidth * 0.3, carHeight * 0.4);

            // Draw wheels
            this.ctx.fillStyle = '#2c3e50';
            const wheelRadius = 3;
            // Front wheels
            this.ctx.beginPath();
            this.ctx.arc(carWidth / 2 - 5, -carHeight / 2 + 5, wheelRadius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.beginPath();
            this.ctx.arc(carWidth / 2 - 5, carHeight / 2 - 5, wheelRadius, 0, Math.PI * 2);
            this.ctx.fill();
            // Back wheels
            this.ctx.beginPath();
            this.ctx.arc(-carWidth / 2 + 5, -carHeight / 2 + 5, wheelRadius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.beginPath();
            this.ctx.arc(-carWidth / 2 + 5, carHeight / 2 - 5, wheelRadius, 0, Math.PI * 2);
            this.ctx.fill();

            // Restore context
            this.ctx.restore();

            // Draw car number badge
            this.ctx.fillStyle = '#fff';
            this.ctx.strokeStyle = '#333';
            this.ctx.lineWidth = 1.5;
            const badgeSize = 12;
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, badgeSize, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();

            // Draw car number
            this.ctx.fillStyle = '#333';
            this.ctx.font = 'bold 9px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(car.id, centerX, centerY);
        }
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ParkingApp();
});

