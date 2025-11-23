/**
 * Dijkstra's Algorithm Implementation for Pathfinding
 * Used to find the shortest path from car entry to parking spot
 */
class Dijkstra {
    constructor(grid) {
        this.grid = grid;
        this.rows = grid.length;
        this.cols = grid[0].length;
    }

    /**
     * Find shortest path from start to end using Dijkstra's algorithm
     * @param {Object} start - {row, col}
     * @param {Object} end - {row, col}
     * @param {boolean} withSteps - If true, returns step-by-step visualization data
     * @returns {Object} - {path: Array, distance: number, steps?: Array}
     */
    findPath(start, end, withSteps = false) {
        const distances = {};
        const previous = {};
        const unvisited = new Set();
        const visited = new Set();
        const steps = []; // For visualization

        // Initialize distances
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const key = `${row},${col}`;
                distances[key] = Infinity;
                unvisited.add(key);
            }
        }

        const startKey = `${start.row},${start.col}`;
        distances[startKey] = 0;

        let stepCount = 0;

        while (unvisited.size > 0) {
            // Find unvisited node with smallest distance
            let current = null;
            let minDistance = Infinity;

            for (const node of unvisited) {
                if (distances[node] < minDistance) {
                    minDistance = distances[node];
                    current = node;
                }
            }

            if (current === null || minDistance === Infinity) {
                break; // No path exists
            }

            const [currentRow, currentCol] = current.split(',').map(Number);

            if (current === `${end.row},${end.col}`) {
                // Reconstruct path
                const path = [];
                let node = current;
                while (node) {
                    const [row, col] = node.split(',').map(Number);
                    path.unshift({ row, col });
                    node = previous[node];
                }
                
                if (withSteps) {
                    // Mark current as visited before adding complete step
                    unvisited.delete(current);
                    visited.add(current);
                    
                    steps.push({
                        step: stepCount++,
                        action: 'visit',
                        current: { row: currentRow, col: currentCol },
                        distance: distances[current],
                        visited: Array.from(visited).map(key => {
                            const [r, c] = key.split(',').map(Number);
                            return { row: r, col: c };
                        })
                    });
                    
                    steps.push({
                        step: stepCount,
                        action: 'complete',
                        path: path,
                        distance: distances[current]
                    });
                } else {
                    unvisited.delete(current);
                    visited.add(current);
                }
                
                return { path, distance: distances[current], steps: withSteps ? steps : undefined };
            }

            if (withSteps) {
                steps.push({
                    step: stepCount++,
                    action: 'visit',
                    current: { row: currentRow, col: currentCol },
                    distance: distances[current],
                    visited: Array.from(visited).map(key => {
                        const [r, c] = key.split(',').map(Number);
                        return { row: r, col: c };
                    })
                });
            }

            unvisited.delete(current);
            visited.add(current);

            const neighbors = this.getNeighbors(currentRow, currentCol);
            const updatedNeighbors = [];

            for (const neighbor of neighbors) {
                const neighborKey = `${neighbor.row},${neighbor.col}`;
                
                if (visited.has(neighborKey)) continue;

                const edgeWeight = this.getEdgeWeight(currentRow, currentCol, neighbor.row, neighbor.col);
                const alt = distances[current] + edgeWeight;

                if (alt < distances[neighborKey]) {
                    distances[neighborKey] = alt;
                    previous[neighborKey] = current;
                    updatedNeighbors.push({ row: neighbor.row, col: neighbor.col, newDistance: alt });
                }
            }

            if (withSteps && updatedNeighbors.length > 0) {
                steps.push({
                    step: stepCount - 1,
                    action: 'update',
                    updatedNeighbors: updatedNeighbors
                });
            }
        }

        return { path: [], distance: Infinity, steps: withSteps ? steps : undefined }; // No path found
    }

    /**
     * Get valid neighboring cells (up, down, left, right)
     * @param {number} row
     * @param {number} col
     * @returns {Array} - Array of {row, col} objects
     */
    getNeighbors(row, col) {
        const neighbors = [];
        const directions = [
            { row: -1, col: 0 },  // Up
            { row: 1, col: 0 },   // Down
            { row: 0, col: -1 },  // Left
            { row: 0, col: 1 }    // Right
        ];

        for (const dir of directions) {
            const newRow = row + dir.row;
            const newCol = col + dir.col;

            if (this.isValidCell(newRow, newCol)) {
                neighbors.push({ row: newRow, col: newCol });
            }
        }

        return neighbors;
    }

    /**
     * Check if cell is valid and traversable
     * @param {number} row
     * @param {number} col
     * @returns {boolean}
     */
    isValidCell(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            return false;
        }
        // 0 = empty/road, 1 = obstacle, 2 = parking spot
        return this.grid[row][col] !== 1;
    }

    /**
     * Get edge weight between two cells
     * @param {number} row1
     * @param {number} col1
     * @param {number} row2
     * @param {number} col2
     * @returns {number}
     */
    getEdgeWeight(row1, col1, row2, col2) {
        // All edges have weight 1 (can be modified for different terrain)
        return 1;
    }

    /**
     * Find nearest available parking spot from start position
     * @param {Object} start - {row, col}
     * @param {Array} parkingSpots - Array of {row, col, occupied: boolean}
     * @param {boolean} withSteps - If true, returns step-by-step visualization data
     * @returns {Object} - {spot: Object, path: Array, distance: number, steps?: Array, unreachableSpots?: Array}
     */
    findNearestParkingSpot(start, parkingSpots, withSteps = false) {
        let nearestSpot = null;
        let shortestPath = null;
        let minDistance = Infinity;
        const unreachableSpots = [];
        let algorithmSteps = null;

        // First pass: find the nearest spot without generating steps (for efficiency)
        for (const spot of parkingSpots) {
            if (spot.occupied) continue;

            const result = this.findPath(start, { row: spot.row, col: spot.col }, false);
            
            if (result.distance === Infinity) {
                unreachableSpots.push(spot);
                continue;
            }
            
            if (result.distance < minDistance) {
                minDistance = result.distance;
                nearestSpot = spot;
                shortestPath = result.path;
            }
        }

        // Second pass: if withSteps is true and we found a nearest spot, generate steps for it
        if (withSteps && nearestSpot) {
            const resultWithSteps = this.findPath(start, { row: nearestSpot.row, col: nearestSpot.col }, true);
            algorithmSteps = resultWithSteps.steps;
            // Use the path from the step-by-step calculation
            shortestPath = resultWithSteps.path;
        }

        return {
            spot: nearestSpot,
            path: shortestPath || [],
            distance: minDistance,
            steps: algorithmSteps,
            unreachableSpots: unreachableSpots
        };
    }
}

