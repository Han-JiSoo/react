import React, { useState, useRef, useCallback } from 'react';
import EmdRegistrationGrid from './EmdRegistrationGrid';
import emdService from '../services/emdService';

const EmdRegistration = () => {
  // 조회 조건
  const [sidoName, setSidoName] = useState('');
  const [sigunguName, setSigunguName] = useState('');
  const [emdName, setEmdName] = useState('');

  // 그리드 데이터
  const [gridData, setGridData] = useState([]);
  const [loading, setLoading] = useState(false);

  // 그리드 API 참조
  const gridApiRef = useRef(null);

  // 그리드 준비 완료 시 호출
  const onGridReady = (params) => {
    gridApiRef.current = params.api;
    console.log('Grid API ready:', gridApiRef.current);
  };

  // 조회 버튼 클릭 핸들러
  const handleSearch = async () => {
    setLoading(true);

    try {
      // 검색 파라미터 생성 (실제 API 방식)
      const params = {
        sidoName: sidoName || undefined,
        sigunguName: sigunguName || undefined,
        emdName: emdName || undefined
      };

      // 서비스 호출 (실제로는 axios로 API 호출)
      const result = await emdService.getEmdList(params);
      setGridData(result);
    } catch (error) {
      console.error('데이터 조회 중 오류 발생:', error);
      alert('데이터 조회에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSidoName('');
    setSigunguName('');
    setEmdName('');
    setGridData([]);
  };

  // 저장 버튼 핸들러: 선택된 데이터를 console.log로 출력
  const handleSave = useCallback(() => {
    if (!gridApiRef.current) {
      console.warn('Grid API가 아직 준비되지 않았습니다.');
      return;
    }

    // gridApiRef를 통해 선택된 행 가져오기
    const selectedRows = gridApiRef.current.getSelectedRows();
    
    console.log('=== 저장된 데이터 ===');
    console.log('선택된 행 개수:', selectedRows.length);
    console.log('선택된 데이터:', selectedRows);
    
    // 그룹 행 제외하고 실제 데이터만 필터링 (isGroup 속성 확인)
    const actualDataRows = selectedRows.filter(row => !row.isGroup);
    console.log('실제 데이터 행 개수:', actualDataRows.length);
    console.log('실제 데이터:', actualDataRows);
  }, []);

  return (
    <div style={{ padding: '20px' }}>
      <h1>읍면동 등록 관리</h1>

      {/* 검색 영역 */}
      <div style={{
        marginBottom: '20px',
        padding: '15px',
        border: '1px solid #ddd',
        borderRadius: '5px',
        backgroundColor: '#f9f9f9'
      }}>
        <div style={{ marginBottom: '10px' }}>
          <label style={{ display: 'inline-block', width: '100px', fontWeight: 'bold' }}>
            시도명:
          </label>
          <input
            type="text"
            placeholder="시도명 입력"
            value={sidoName}
            onChange={(e) => setSidoName(e.target.value)}
            style={{
              padding: '8px',
              width: '200px'
            }}
          />
        </div>

        <div style={{ marginBottom: '10px' }}>
          <label style={{ display: 'inline-block', width: '100px', fontWeight: 'bold' }}>
            시군구명:
          </label>
          <input
            type="text"
            placeholder="시군구명 입력"
            value={sigunguName}
            onChange={(e) => setSigunguName(e.target.value)}
            style={{
              padding: '8px',
              width: '200px'
            }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'inline-block', width: '100px', fontWeight: 'bold' }}>
            읍면동명:
          </label>
          <input
            type="text"
            placeholder="읍면동명 입력"
            value={emdName}
            onChange={(e) => setEmdName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSearch();
              }
            }}
            style={{
              padding: '8px',
              width: '200px'
            }}
          />
        </div>

        <div style={{ textAlign: 'center' }}>
          <button
            onClick={handleSearch}
            disabled={loading}
            style={{
              padding: '10px 30px',
              marginRight: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              backgroundColor: loading ? '#6c757d' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          >
            {loading ? '조회 중...' : '조회'}
          </button>
          <button
            onClick={handleReset}
            disabled={loading}
            style={{
              padding: '10px 30px',
              cursor: loading ? 'not-allowed' : 'pointer',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              fontSize: '14px',
              opacity: loading ? 0.6 : 1
            }}
          >
            초기화
          </button>
        </div>
      </div>

      {/* 저장 버튼 */}
      <div style={{ marginBottom: '10px', textAlign: 'right' }}>
        <button
          onClick={handleSave}
          style={{
            padding: '10px 30px',
            cursor: 'pointer',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: 'bold'
          }}
        >
          저장
        </button>
      </div>

      {/* AG Grid 자식 컴포넌트 */}
      <EmdRegistrationGrid rowData={gridData} onGridReady={onGridReady} gridApiRef={gridApiRef} />
    </div>
  );
};

export default EmdRegistration;
