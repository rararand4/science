const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = new sqlite3.Database(':memory:');
    this.initializeDatabase();
  }

  initializeDatabase() {
    const createElementsTable = `
      CREATE TABLE IF NOT EXISTS elements (
        atomic_number INTEGER PRIMARY KEY,
        symbol TEXT NOT NULL,
        name TEXT NOT NULL,
        protons INTEGER NOT NULL,
        neutrons INTEGER NOT NULL,
        group_number INTEGER NOT NULL,
        period INTEGER NOT NULL,
        common_ion_charge INTEGER,
        ion_type TEXT NOT NULL,
        electron_config TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createSimulationLogsTable = `
      CREATE TABLE IF NOT EXISTS simulation_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        atomic_number INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        simulation_type TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (atomic_number) REFERENCES elements (atomic_number)
      )
    `;

    this.db.run(createElementsTable, (err) => {
      if (err) {
        console.error('Elements 테이블 생성 오류:', err);
      } else {
        console.log('Elements 테이블이 생성되었습니다.');
        this.db.run(createSimulationLogsTable, (err) => {
          if (err) {
            console.error('Simulation logs 테이블 생성 오류:', err);
          } else {
            console.log('Simulation logs 테이블이 생성되었습니다.');
            this.insertElementData();
          }
        });
      }
    });
  }

  insertElementData() {
    const elements = [
      { atomic_number: 1, symbol: 'H', name: '수소', protons: 1, neutrons: 0, group_number: 1, period: 1, common_ion_charge: 1, ion_type: 'cation', electron_config: '1' },
      { atomic_number: 2, symbol: 'He', name: '헬륨', protons: 2, neutrons: 2, group_number: 18, period: 1, common_ion_charge: 0, ion_type: 'noble', electron_config: '2' },
      { atomic_number: 3, symbol: 'Li', name: '리튬', protons: 3, neutrons: 4, group_number: 1, period: 2, common_ion_charge: 1, ion_type: 'cation', electron_config: '2,1' },
      { atomic_number: 4, symbol: 'Be', name: '베릴륨', protons: 4, neutrons: 5, group_number: 2, period: 2, common_ion_charge: 2, ion_type: 'cation', electron_config: '2,2' },
      { atomic_number: 5, symbol: 'B', name: '붕소', protons: 5, neutrons: 6, group_number: 13, period: 2, common_ion_charge: 3, ion_type: 'cation', electron_config: '2,3' },
      { atomic_number: 6, symbol: 'C', name: '탄소', protons: 6, neutrons: 6, group_number: 14, period: 2, common_ion_charge: 0, ion_type: 'neutral', electron_config: '2,4' },
      { atomic_number: 7, symbol: 'N', name: '질소', protons: 7, neutrons: 7, group_number: 15, period: 2, common_ion_charge: -3, ion_type: 'anion', electron_config: '2,5' },
      { atomic_number: 8, symbol: 'O', name: '산소', protons: 8, neutrons: 8, group_number: 16, period: 2, common_ion_charge: -2, ion_type: 'anion', electron_config: '2,6' },
      { atomic_number: 9, symbol: 'F', name: '플루오린', protons: 9, neutrons: 10, group_number: 17, period: 2, common_ion_charge: -1, ion_type: 'anion', electron_config: '2,7' },
      { atomic_number: 10, symbol: 'Ne', name: '네온', protons: 10, neutrons: 10, group_number: 18, period: 2, common_ion_charge: 0, ion_type: 'noble', electron_config: '2,8' },
      { atomic_number: 11, symbol: 'Na', name: '나트륨', protons: 11, neutrons: 12, group_number: 1, period: 3, common_ion_charge: 1, ion_type: 'cation', electron_config: '2,8,1' },
      { atomic_number: 12, symbol: 'Mg', name: '마그네슘', protons: 12, neutrons: 12, group_number: 2, period: 3, common_ion_charge: 2, ion_type: 'cation', electron_config: '2,8,2' },
      { atomic_number: 13, symbol: 'Al', name: '알루미늄', protons: 13, neutrons: 14, group_number: 13, period: 3, common_ion_charge: 3, ion_type: 'cation', electron_config: '2,8,3' },
      { atomic_number: 14, symbol: 'Si', name: '규소', protons: 14, neutrons: 14, group_number: 14, period: 3, common_ion_charge: 0, ion_type: 'neutral', electron_config: '2,8,4' },
      { atomic_number: 15, symbol: 'P', name: '인', protons: 15, neutrons: 16, group_number: 15, period: 3, common_ion_charge: -3, ion_type: 'anion', electron_config: '2,8,5' },
      { atomic_number: 16, symbol: 'S', name: '황', protons: 16, neutrons: 16, group_number: 16, period: 3, common_ion_charge: -2, ion_type: 'anion', electron_config: '2,8,6' },
      { atomic_number: 17, symbol: 'Cl', name: '염소', protons: 17, neutrons: 18, group_number: 17, period: 3, common_ion_charge: -1, ion_type: 'anion', electron_config: '2,8,7' },
      { atomic_number: 18, symbol: 'Ar', name: '아르곤', protons: 18, neutrons: 22, group_number: 18, period: 3, common_ion_charge: 0, ion_type: 'noble', electron_config: '2,8,8' },
      { atomic_number: 19, symbol: 'K', name: '칼륨', protons: 19, neutrons: 20, group_number: 1, period: 4, common_ion_charge: 1, ion_type: 'cation', electron_config: '2,8,8,1' },
      { atomic_number: 20, symbol: 'Ca', name: '칼슘', protons: 20, neutrons: 20, group_number: 2, period: 4, common_ion_charge: 2, ion_type: 'cation', electron_config: '2,8,8,2' }
    ];

    const insertStmt = this.db.prepare(`
      INSERT INTO elements (atomic_number, symbol, name, protons, neutrons, group_number, period, common_ion_charge, ion_type, electron_config)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    elements.forEach(element => {
      insertStmt.run([
        element.atomic_number,
        element.symbol,
        element.name,
        element.protons,
        element.neutrons,
        element.group_number,
        element.period,
        element.common_ion_charge,
        element.ion_type,
        element.electron_config
      ]);
    });

    insertStmt.finalize();
    console.log('원소 데이터가 삽입되었습니다.');
  }

  // 모든 원소 조회
  getAllElements(callback) {
    this.db.all('SELECT * FROM elements ORDER BY atomic_number', callback);
  }

  // 원자번호로 원소 조회
  getElementById(atomicNumber, callback) {
    this.db.get('SELECT * FROM elements WHERE atomic_number = ?', [atomicNumber], callback);
  }

  // 원소기호로 원소 조회
  getElementBySymbol(symbol, callback) {
    this.db.get('SELECT * FROM elements WHERE UPPER(symbol) = UPPER(?)', [symbol], callback);
  }

  // 이온 타입별 원소 조회
  getElementsByIonType(ionType, callback) {
    this.db.all('SELECT * FROM elements WHERE ion_type = ? ORDER BY atomic_number', [ionType], callback);
  }

  // 시뮬레이션 로그 저장
  logSimulation(atomicNumber, symbol, simulationType, callback) {
    this.db.run(
      'INSERT INTO simulation_logs (atomic_number, symbol, simulation_type) VALUES (?, ?, ?)',
      [atomicNumber, symbol, simulationType],
      callback
    );
  }

  // 시뮬레이션 통계 조회
  getSimulationStats(callback) {
    const query = `
      SELECT 
        e.ion_type,
        COUNT(sl.id) as simulation_count,
        COUNT(DISTINCT sl.atomic_number) as unique_elements
      FROM elements e
      LEFT JOIN simulation_logs sl ON e.atomic_number = sl.atomic_number
      GROUP BY e.ion_type
      ORDER BY simulation_count DESC
    `;
    this.db.all(query, callback);
  }

  // 인기 원소 조회
  getPopularElements(limit = 5, callback) {
    const query = `
      SELECT 
        e.*,
        COUNT(sl.id) as simulation_count
      FROM elements e
      LEFT JOIN simulation_logs sl ON e.atomic_number = sl.atomic_number
      GROUP BY e.atomic_number
      ORDER BY simulation_count DESC, e.atomic_number ASC
      LIMIT ?
    `;
    this.db.all(query, [limit], callback);
  }
}

module.exports = Database;