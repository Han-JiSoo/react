import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * 그리드 유틸리티 함수들
 * AG Grid Community에서 트리 그리드를 구현하기 위한 공통 유틸리티
 * 다른 그리드 컴포넌트에서도 재사용 가능
 */

export const GridUtils = {

  /**
   * 순번 컬럼 valueGetter 함수 (그룹 최하위 레벨별로 인덱스 계산)
   * @param {Object} params - AG Grid valueGetter params
   * @returns {string|number} 순번 또는 빈 문자열
   */
  seqValueGetter: (params) => {
    if (params.data?.isGroup || !params.api || !params.node || !params.data?.groupHierarchy) {
      return '';
    }

    const currentGroupHierarchy = params.data.groupHierarchy;
    const displayedRowCount = params.api.getDisplayedRowCount();
    
    // 현재 노드의 인덱스 찾기
    let currentIndex = -1;
    for (let i = 0; i < displayedRowCount; i++) {
      if (params.api.getDisplayedRowAtIndex(i) === params.node) {
        currentIndex = i;
        break;
      }
    }

    if (currentIndex < 0) {
      return '';
    }

    // 현재 노드보다 앞에 있는 행들을 역순으로 순회하여 최하위 그룹 행 찾기
    let bottomGroupId = null;
    for (let i = currentIndex - 1; i >= 0; i--) {
      const node = params.api.getDisplayedRowAtIndex(i);
      
      if (!node?.data?.isGroup || !node.data.groupHierarchy) {
        continue;
      }

      const groupPath = node.data.groupHierarchy.join('|');
      const currentPathStart = currentGroupHierarchy.slice(0, node.data.groupHierarchy.length).join('|');
      
      // 현재 데이터의 경로가 이 그룹 경로로 시작하고, 가장 길고 가까운 그룹 행이 최하위 그룹
      if (currentPathStart === groupPath && (!bottomGroupId || groupPath.length > bottomGroupId.length)) {
        bottomGroupId = groupPath;
      }
    }

    // 최하위 그룹 ID가 없으면 기본값 사용 (마지막 요소 제외한 경로)
    if (!bottomGroupId) {
      bottomGroupId = currentGroupHierarchy.slice(0, -1).join('|');
    }

    const bottomGroupPathLength = bottomGroupId.split('|').length;

    // 현재 노드까지 순회하여 같은 최하위 그룹 내의 데이터 행 카운트
    let sequenceNumber = 0;
    for (let i = 0; i < currentIndex; i++) {
      const node = params.api.getDisplayedRowAtIndex(i);
      
      if (!node?.data || node.data.isGroup || !node.data.groupHierarchy) {
        continue;
      }

      const nodeBottomGroupId = node.data.groupHierarchy.slice(0, bottomGroupPathLength).join('|');
      if (nodeBottomGroupId === bottomGroupId) {
        sequenceNumber++;
      }
    }

    return sequenceNumber + 1;
  },

  /**
   * 그룹 컬럼 valueGetter 함수
   * @param {Object} params - AG Grid valueGetter params
   * @returns {string} 그룹 값 또는 빈 문자열
   */
  groupValueGetter: (params) => {
    if (!params.data?.isGroup || !params.data?.groupHierarchy) {
      return '';
    }

    const groupLevel = params.colDef?.context?.groupLevel;

    if (groupLevel === undefined) {
      return '';
    }

    const dataLevel = params.data.groupHierarchy.length;

    if (dataLevel === groupLevel + 1) {
      return params.data.groupHierarchy[groupLevel];
    }

    return '';
  },

  /**
   * columnDefs에서 hierarchyLevels 추출
   * @param {Array} columnDefs - 컬럼 정의 배열
   * @returns {Array} hierarchyLevels 배열 {level, field, headerName, width}
   */
  extractHierarchyLevels: (columnDefs) => {
    const groupedColumns = columnDefs
      .filter(column => column.context?.group === true && column.context?.groupLevel !== undefined)
      .sort((columnA, columnB) => columnA.context.groupLevel - columnB.context.groupLevel);

    return groupedColumns.map(column => ({
      level: column.context.groupLevel,
      field: column.field,
      headerName: column.headerName || column.field,
      width: column.width || 150
    }));
  },

  /**
   * rowData에 groupHierarchy 추가
   * @param {Array} rowData - 원본 데이터 배열
   * @param {Array} hierarchyLevels - 계층 레벨 배열
   * @returns {Array} groupHierarchy가 추가된 데이터 배열
   */
  processRowData: (rowData, hierarchyLevels) => {
    if (!rowData || rowData.length === 0) {
      return [];
    }

    // hierarchyLevels가 비어있으면 원본 데이터 그대로 반환
    if (hierarchyLevels.length === 0) {
      return rowData;
    }

    return rowData.map((row, rowIndex) => {
      if (row.groupHierarchy) {
        // 이미 groupHierarchy가 있으면 isGroup이 없으면 false로 설정
        if (row.isGroup !== undefined) {
          return row;
        }
        return { ...row, isGroup: false, _rowIndex: rowIndex };
      }

      // hierarchyLevels의 field 순서대로 값을 추출하여 groupHierarchy 생성
      const groupHierarchy = hierarchyLevels.map(level => row[level.field]).filter(Boolean);
      // 실제 데이터 행은 항상 isGroup: false로 설정하고 원본 인덱스 저장 (그룹 행과 구분)
      return { ...row, groupHierarchy, isGroup: false, _rowIndex: rowIndex };
    });
  },

  /**
   * 계층 구조로 데이터 변환 (재귀적으로 그룹 행과 데이터 행 생성)
   * @param {Array} processedRowData - groupHierarchy가 추가된 데이터 배열
   * @param {Array} hierarchyLevels - 계층 레벨 배열
   * @param {Array} collapsedRows - 접힌 그룹 ID 배열
   * @returns {Array} 계층 구조로 변환된 데이터 배열
   */
  buildHierarchicalData: (processedRowData, hierarchyLevels, collapsedRows) => {
    if (!processedRowData || !processedRowData.length) {
      return [];
    }

    // group: true인 컬럼이 없으면 계층 구조 없이 원본 데이터 그대로 반환
    if (!hierarchyLevels.length) {
      return processedRowData;
    }

    // 최대 계층 레벨 수 (hierarchyLevels 개수)
    const maxLevel = hierarchyLevels.length;
    const hierarchicalData = [];

    // 재귀 함수로 계층 구조 생성
    const buildHierarchy = (parentPath = [], currentLevel = 0) => {
      if (currentLevel >= maxLevel) {
        return;
      } 

      // 현재 레벨의 유니크한 경로 추출 (그룹 행이 아닌 실제 데이터에서만)
      const levelPaths = new Set();
      
      processedRowData.forEach(row => {
        // isGroup 속성으로 구분: 그룹 행이 아니고, groupHierarchy가 현재 레벨 이상인 경우만 처리
        if (!row.isGroup && row.groupHierarchy && row.groupHierarchy.length > currentLevel) {
          const path = row.groupHierarchy.slice(0, currentLevel + 1);

          // 부모 경로와 일치하는지 확인
          const matchesParent = !parentPath.length ||
            path.slice(0, parentPath.length).every((value, pathIndex) => value === parentPath[pathIndex]);

          if (matchesParent) {
            levelPaths.add(path.join('|'));
          }
        }
      });

      // 각 경로에 대해 처리 (모든 레벨에서 동일한 로직)
      Array.from(levelPaths).forEach(pathString => {
        const path = pathString.split('|');
        // getRowId와 동일한 형식으로 ID 생성 (접두사 없이)
        const rowId = pathString;
        // expand 상태: collapsedRows에 있으면 접힌 상태
        const isExpanded = !collapsedRows.includes(rowId);
        
        // 모든 레벨에서 그룹 행 생성 (isGroup: true)
        const groupRow = {
          groupHierarchy: path,
          isGroup: true
        };
        hierarchicalData.push(groupRow);

        // 확장되어 있으면 하위 항목 처리
        if (isExpanded) {
          // path로 시작하는 실제 데이터만 필터링 (isGroup: false)
          const matchingRows = processedRowData.filter(row => {
            return !row.isGroup &&
                   row.groupHierarchy &&
                   path.every((value, pathIndex) => row.groupHierarchy[pathIndex] === value);
          });
          
          // 다음 레벨 그룹이 있는지 확인 (groupHierarchy 길이가 path.length보다 큰 실제 데이터가 있는지)
          const hasNextLevelGroup = matchingRows.some(row => 
            row.groupHierarchy.length > path.length
          );
          
          if (hasNextLevelGroup && currentLevel + 1 < maxLevel) {
            // 다음 레벨 그룹이 있으면 하위 레벨 처리 (재귀 호출)
            buildHierarchy(path, currentLevel + 1);
          } else {
            // 다음 레벨 그룹이 없으면 실제 데이터 추가 (isGroup: false인 모든 데이터)
            // path로 시작하는 실제 데이터를 모두 추가 (길이 제한 없음)
            matchingRows.forEach(childRow => {
              hierarchicalData.push(childRow);
            });
          }
        }
      });
    };

    // 최상위 레벨부터 시작
    buildHierarchy([], 0);

    return hierarchicalData;
  },

  /**
   * autoExpandAll에 따라 초기 collapsedRows 생성
   * @param {Array} rowData - 원본 데이터 배열
   * @param {Array} hierarchyLevels - 계층 레벨 배열
   * @param {boolean} autoExpandAll - 자동 확장 여부
   * @returns {Array} 초기 collapsedRows 배열
   */
  getInitialCollapsedRows: (rowData, hierarchyLevels, autoExpandAll) => {
    if (autoExpandAll || !rowData || !rowData.length || !hierarchyLevels.length) {
      return [];
    }

    // 모든 그룹 경로를 수집하여 collapsedRows에 추가
    const allGroupPaths = new Set();

    // hierarchyLevels의 field 순서대로 groupHierarchy 생성
    rowData.forEach(row => {
      const groupHierarchy = hierarchyLevels.map(level => row[level.field]).filter(Boolean);

      if (groupHierarchy.length > 0) {
        // 각 레벨의 경로를 추가 (getRowId와 동일한 형식 - 접두사 없이)
        for (let levelIndex = 1; levelIndex <= groupHierarchy.length; levelIndex++) {
          const path = groupHierarchy.slice(0, levelIndex);
          allGroupPaths.add(path.join('|'));
        }
      }
    });

    return Array.from(allGroupPaths);
  },

  /**
   * getRowId 함수 생성 (AG Grid용)
   * @returns {Function} getRowId 함수
   */
  createGetRowId: () => {
    return (params) => {
      // 그룹 행만 명시적으로 ID 생성 (경로를 조인)
      if (params.data?.isGroup && params.data?.groupHierarchy) {
        return params.data.groupHierarchy.join('|');
      }
      // 실제 데이터 행: _rowIndex를 문자열로 변환 (fallback: rowIndex, 접두사 없이)
      return (params.data?._rowIndex ?? params.rowIndex).toString();
    };
  },

  /**
   * 로우 그룹핑 설정을 한 번에 처리하는 통합 함수
   * @param {Object} config - 그룹핑 설정
   * @param {Array} config.columnDefs - 컬럼 정의 배열
   * @param {Array} config.rowData - 원본 데이터 배열
   * @param {boolean} config.autoExpandAll - 자동 확장 여부
   * @returns {Object} 그룹핑 관련 모든 결과
   */
  setupRowGrouping: ({ columnDefs, rowData, autoExpandAll = true }) => {
    // 1. hierarchyLevels 추출
    const hierarchyLevels = GridUtils.extractHierarchyLevels(columnDefs);
    
    // 2. rowData에 groupHierarchy 추가
    const processedRowData = GridUtils.processRowData(rowData, hierarchyLevels);
    
    // 3. 초기 collapsedRows 생성
    const initialCollapsedRows = GridUtils.getInitialCollapsedRows(rowData, hierarchyLevels, autoExpandAll);
    
    // 4. getRowId 함수 생성
    const getRowId = GridUtils.createGetRowId();
    
    // 5. collapsedRows를 받아서 hierarchicalData를 생성하는 함수 반환
    const buildFilteredRowData = (collapsedRows) => {
      return GridUtils.buildHierarchicalData(processedRowData, hierarchyLevels, collapsedRows);
    };

    return {
      hierarchyLevels,
      processedRowData,
      initialCollapsedRows,
      getRowId,
      buildFilteredRowData
    };
  },

  /**
   * 로우 그룹핑을 위한 커스텀 Hook
   * 그룹 행의 expand/collapse 상태를 관리
   * @param {Array} initialCollapsedRows - 초기 접힌 그룹 ID 배열
   * @returns {Object} { collapsedRows, toggleRow, toggleRowRef }
   */
  useRowGrouping: (initialCollapsedRows = []) => {
    // 접기/펼치기 상태 관리 (접힌 그룹 ID 목록)
    const [collapsedRows, setCollapsedRows] = useState(initialCollapsedRows);

    // toggleRow 함수를 ref로 저장하여 cellRenderer에서 접근 가능하도록 함
    const toggleRowRef = useRef(null);

    // 행 접기/펼치기 토글 함수
    const toggleRow = useCallback((rowId) => {
      setCollapsedRows((prevCollapsedRows) => {
        if (prevCollapsedRows.includes(rowId)) {
          // 접기 해제: collapsedRows에서 제거
          return prevCollapsedRows.filter(id => id !== rowId);
        } else {
          // 접기: collapsedRows에 추가
          return [...prevCollapsedRows, rowId];
        }
      });
    }, []);

    // toggleRow를 ref에 저장하여 항상 최신 버전에 접근 가능하도록 함
    toggleRowRef.current = toggleRow;

    // initialCollapsedRows가 변경되면 collapsedRows 초기화
    useEffect(() => {
      setCollapsedRows(initialCollapsedRows);
    }, [initialCollapsedRows]);

    return {
      collapsedRows,
      toggleRow,
      toggleRowRef
    };
  }
};