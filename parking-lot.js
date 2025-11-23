/**
 * Parking Lot Management System
 * Manages parking spots, obstacles, and car movements
 */
class ParkingLot {
    constructor(rows = 15, cols = 20) {
        this.rows = rows;
        this.cols = cols;
        this.grid = this.initializeGrid();
        this.parkingSpots = [];
        this.entryPoints = [];
        this.cars = [];
        this.dijkstra = new Dijkstra(this.grid);
        
        this.initializeParkingLot();
    }

    /**
     * Initialize empty grid
     * 0 = road/empty, 1 = obstacle, 2 = parking spot
     */
    initializeGrid() {
        const grid = [];
        for (let row = 0; row < this.rows; row++) {
            grid[row] = new Array(this.cols).fill(0);
        }
        return grid;
    }

    /**
     * Initialize parking lot with obstacles and parking spots
     */
    initializeParkingLot() {
        // Add entry points at the edges
        this.entryPoints = [
            { row: 0, col: Math.floor(this.cols / 2) },
            { row: this.rows - 1, col: Math.floor(this.cols / 2) }
        ];

        // Create parking rows with aisles
        this.createParkingLayout();
    }

    /**
     * Create parking layout with rows of parking spots
     */
    createParkingLayout() {
        // Clear existing parking spots
        this.parkingSpots = [];

        // Add pre-entry parking spots near entry points (before main parking area)
        this.addPreEntryParkingSpots();

        // Create horizontal parking rows with better spacing
        for (let row = 3; row < this.rows - 3; row += 3) {
            // Left side parking spots - ensure road access
            for (let col = 2; col < Math.floor(this.cols / 2) - 1; col += 2) {
                // Make sure there's a road next to each spot
                if (col + 1 < this.cols / 2) {
                    this.addParkingSpot(row, col, 'left');
                }
            }
            
            // Right side parking spots - ensure road access
            for (let col = Math.floor(this.cols / 2) + 2; col < this.cols - 2; col += 2) {
                // Make sure there's a road next to each spot
                if (col - 1 > this.cols / 2) {
                    this.addParkingSpot(row, col, 'right');
                }
            }
        }

        // Add more obstacles (columns, trees, etc.)
        this.addObstacles();
    }

    /**
     * Add parking spots near entry points (pre-entry parking)
     */
    addPreEntryParkingSpots() {
        // Top entry - add spots on both sides
        const topEntryCol = Math.floor(this.cols / 2);
        
        // Left side of top entry
        for (let col = topEntryCol - 4; col >= 2; col -= 2) {
            if (col >= 2 && col < topEntryCol - 1) {
                this.addParkingSpot(1, col, 'left');
            }
        }
        
        // Right side of top entry
        for (let col = topEntryCol + 4; col < this.cols - 2; col += 2) {
            if (col > topEntryCol + 1 && col < this.cols - 2) {
                this.addParkingSpot(1, col, 'right');
            }
        }

        // Bottom entry - add spots on both sides
        const bottomEntryCol = Math.floor(this.cols / 2);
        
        // Left side of bottom entry
        for (let col = bottomEntryCol - 4; col >= 2; col -= 2) {
            if (col >= 2 && col < bottomEntryCol - 1) {
                this.addParkingSpot(this.rows - 2, col, 'left');
            }
        }
        
        // Right side of bottom entry
        for (let col = bottomEntryCol + 4; col < this.cols - 2; col += 2) {
            if (col > bottomEntryCol + 1 && col < this.cols - 2) {
                this.addParkingSpot(this.rows - 2, col, 'right');
            }
        }
    }

    /**
     * Add a parking spot to the grid
     */
    addParkingSpot(row, col, direction) {
        if (this.isValidPosition(row, col)) {
            this.grid[row][col] = 2;
            this.parkingSpots.push({
                row,
                col,
                occupied: false,
                direction,
                id: this.parkingSpots.length
            });
        }
    }

    /**
     * Add obstacles to the parking lot
     */
    addObstacles() {
        // Add more columns/pillars/trees throughout the parking lot
        // Make sure obstacles don't block all paths to parking spots
        const obstacles = [
            // Central obstacles
            { row: 4, col: 6 },
            { row: 5, col: 9 },
            { row: 6, col: 13 },
            { row: 7, col: 7 },
            { row: 8, col: 11 },
            { row: 9, col: 15 },
            { row: 10, col: 8 },
            { row: 11, col: 12 },
            { row: 12, col: 16 },
            // Side obstacles
            { row: 4, col: 3 },
            { row: 7, col: 17 },
            { row: 10, col: 4 },
            { row: 13, col: 18 }
        ];

        for (const obs of obstacles) {
            if (this.isValidPosition(obs.row, obs.col)) {
                // Only add obstacle if it's not a parking spot
                if (this.grid[obs.row][obs.col] !== 2) {
                    this.grid[obs.row][obs.col] = 1;
                }
            }
        }
    }

    /**
     * Check if position is valid
     */
    isValidPosition(row, col) {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }

    /**
     * Park a car - find nearest spot and calculate path
     */
    parkCar(carId, entryPointIndex = 0, withSteps = false) {
        const entryPoint = this.entryPoints[entryPointIndex];
        const result = this.dijkstra.findNearestParkingSpot(entryPoint, this.parkingSpots, withSteps);

        if (!result.spot) {
            return { 
                success: false, 
                message: 'No available parking spots',
                unreachableSpots: result.unreachableSpots || []
            };
        }

        // Mark spot as occupied
        result.spot.occupied = true;

        // Create car object
        const car = {
            id: carId,
            entryPoint: entryPoint,
            parkingSpot: result.spot,
            path: result.path,
            distance: result.distance,
            currentPosition: entryPoint,
            pathIndex: 0,
            algorithmSteps: result.steps
        };

        this.cars.push(car);

        return {
            success: true,
            car: car,
            message: `Car ${carId} assigned to parking spot at (${result.spot.row}, ${result.spot.col})`,
            unreachableSpots: result.unreachableSpots || []
        };
    }

    /**
     * Move car along its path (for animation)
     */
    moveCar(carId) {
        const car = this.cars.find(c => c.id === carId);
        if (!car || car.pathIndex >= car.path.length - 1) {
            return { arrived: true, position: car?.parkingSpot };
        }

        car.pathIndex++;
        car.currentPosition = car.path[car.pathIndex];

        return {
            arrived: false,
            position: car.currentPosition
        };
    }

    /**
     * Remove car from parking lot
     */
    removeCar(carId) {
        const carIndex = this.cars.findIndex(c => c.id === carId);
        if (carIndex === -1) return false;

        const car = this.cars[carIndex];
        car.parkingSpot.occupied = false;
        this.cars.splice(carIndex, 1);
        return true;
    }

    /**
     * Get available parking spots count
     */
    getAvailableSpotsCount() {
        return this.parkingSpots.filter(spot => !spot.occupied).length;
    }

    /**
     * Get total parking spots count
     */
    getTotalSpotsCount() {
        return this.parkingSpots.length;
    }
}

