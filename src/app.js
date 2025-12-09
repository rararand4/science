const express = require('express');
const cors = require('cors');
const Database = require('./database');

const app = express();
const port = 3001;
const db = new Database();

// 미들웨어
app.use(cors());
app.use(express.json());

// 요청 로깅 미들웨어
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// ==================== 원소 관련 API ====================

// 모든 원소 조회
app.get('/api/elements', (req, res) => {
  db.getAllElements((err, rows) => {
    if (err) {
      console.error('원소 조회 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '원소 데이터를 조회하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else {
      res.json({ 
        success: true, 
        data: rows,
        count: rows.length 
      });
    }
  });
});

// 원자번호로 원소 조회
app.get('/api/elements/atomic/:number', (req, res) => {
  const atomicNumber = parseInt(req.params.number);
  
  if (isNaN(atomicNumber) || atomicNumber < 1 || atomicNumber > 20) {
    return res.status(400).json({ 
      success: false, 
      message: '유효하지 않은 원자번호입니다. (1-20 범위)' 
    });
  }

  db.getElementById(atomicNumber, (err, row) => {
    if (err) {
      console.error('원소 조회 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '원소 데이터를 조회하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else if (!row) {
      res.status(404).json({ 
        success: false, 
        message: `원자번호 ${atomicNumber}에 해당하는 원소를 찾을 수 없습니다.` 
      });
    } else {
      res.json({ 
        success: true, 
        data: row 
      });
    }
  });
});

// 원소기호로 원소 조회
app.get('/api/elements/symbol/:symbol', (req, res) => {
  const symbol = req.params.symbol;
  
  if (!symbol || symbol.length > 2) {
    return res.status(400).json({ 
      success: false, 
      message: '유효하지 않은 원소기호입니다.' 
    });
  }

  db.getElementBySymbol(symbol, (err, row) => {
    if (err) {
      console.error('원소 조회 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '원소 데이터를 조회하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else if (!row) {
      res.status(404).json({ 
        success: false, 
        message: `원소기호 "${symbol}"에 해당하는 원소를 찾을 수 없습니다.` 
      });
    } else {
      res.json({ 
        success: true, 
        data: row 
      });
    }
  });
});

// 이온 타입별 원소 조회
app.get('/api/elements/ion-type/:type', (req, res) => {
  const ionType = req.params.type;
  const validTypes = ['cation', 'anion', 'noble', 'neutral'];
  
  if (!validTypes.includes(ionType)) {
    return res.status(400).json({ 
      success: false, 
      message: `유효하지 않은 이온 타입입니다. 사용 가능한 타입: ${validTypes.join(', ')}` 
    });
  }

  db.getElementsByIonType(ionType, (err, rows) => {
    if (err) {
      console.error('이온 타입별 원소 조회 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '이온 타입별 원소 데이터를 조회하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else {
      res.json({ 
        success: true, 
        data: rows,
        count: rows.length,
        ion_type: ionType 
      });
    }
  });
});

// ==================== 시뮬레이션 관련 API ====================

// 시뮬레이션 실행 로그 저장
app.post('/api/simulation/log', (req, res) => {
  const { atomic_number, symbol, simulation_type } = req.body;
  
  if (!atomic_number || !symbol || !simulation_type) {
    return res.status(400).json({ 
      success: false, 
      message: '필수 필드가 누락되었습니다. (atomic_number, symbol, simulation_type)' 
    });
  }

  const validSimulationTypes = ['ionization', 'visualization', 'animation'];
  if (!validSimulationTypes.includes(simulation_type)) {
    return res.status(400).json({ 
      success: false, 
      message: `유효하지 않은 시뮬레이션 타입입니다. 사용 가능한 타입: ${validSimulationTypes.join(', ')}` 
    });
  }

  db.logSimulation(atomic_number, symbol, simulation_type, function(err) {
    if (err) {
      console.error('시뮬레이션 로그 저장 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '시뮬레이션 로그를 저장하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else {
      res.status(201).json({ 
        success: true, 
        message: '시뮬레이션 로그가 저장되었습니다.',
        log_id: this.lastID 
      });
    }
  });
});

// 시뮬레이션 통계 조회
app.get('/api/simulation/stats', (req, res) => {
  db.getSimulationStats((err, rows) => {
    if (err) {
      console.error('시뮬레이션 통계 조회 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '시뮬레이션 통계를 조회하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else {
      res.json({ 
        success: true, 
        data: rows 
      });
    }
  });
});

// 인기 원소 조회
app.get('/api/simulation/popular', (req, res) => {
  const limit = parseInt(req.query.limit) || 5;
  
  if (limit < 1 || limit > 20) {
    return res.status(400).json({ 
      success: false, 
      message: '제한 개수는 1-20 범위여야 합니다.' 
    });
  }

  db.getPopularElements(limit, (err, rows) => {
    if (err) {
      console.error('인기 원소 조회 오류:', err);
      res.status(500).json({ 
        success: false, 
        message: '인기 원소 데이터를 조회하는 중 오류가 발생했습니다.',
        error: err.message 
      });
    } else {
      res.json({ 
        success: true, 
        data: rows,
        limit: limit 
      });
    }
  });
});

// ==================== 유틸리티 API ====================

// API 상태 확인
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: '원소 이온화 시뮬레이션 API가 정상 작동 중입니다.',
    timestamp: new Date().toISOString(),
    version: '1.0.0' 
  });
});

// 지원하는 원소 범위 정보
app.get('/api/info', (req, res) => {
  res.json({
    success: true,
    data: {
      supported_elements: {
        range: '1-20',
        description: '수소(H)부터 칼슘(Ca)까지'
      },
      ion_types: {
        cation: '양이온 (1-3족, 13족)',
        anion: '음이온 (15-17족)',
        noble: '희가스 (18족)',
        neutral: '중성 원자 (기타)'
      },
      simulation_types: ['ionization', 'visualization', 'animation'],
      features: [
        '실시간 전자 궤도 시각화',
        '자연 이온화 패턴 반영',
        '이온 종류별 분류',
        '시뮬레이션 통계 추적'
      ]
    }
  });
});

// 404 에러 핸들러
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: '요청한 API 엔드포인트를 찾을 수 없습니다.',
    available_endpoints: [
      'GET /api/health',
      'GET /api/info',
      'GET /api/elements',
      'GET /api/elements/atomic/:number',
      'GET /api/elements/symbol/:symbol',
      'GET /api/elements/ion-type/:type',
      'POST /api/simulation/log',
      'GET /api/simulation/stats',
      'GET /api/simulation/popular'
    ]
  });
});

// 전역 에러 핸들러
app.use((err, req, res, next) => {
  console.error('서버 오류:', err);
  res.status(500).json({ 
    success: false, 
    message: '서버 내부 오류가 발생했습니다.',
    error: process.env.NODE_ENV === 'development' ? err.message : '내부 서버 오류'
  });
});

// 서버 시작
app.listen(port, () => {
  console.log(`\n🚀 원소 이온화 시뮬레이션 API 서버가 포트 ${port}에서 실행 중입니다.`);
  console.log(`📊 API 문서: http://localhost:${port}/api/info`);
  console.log(`💚 상태 확인: http://localhost:${port}/api/health`);
  console.log(`🧪 원소 목록: http://localhost:${port}/api/elements\n`);
});

module.exports = app;