import React, { useState, useMemo, useCallback } from 'react';
import { AgGridReact } from 'ag-grid-react';
import { AllCommunityModule } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import { GridUtils } from '../utils/gridUtils';
import { GroupCellRenderer } from './GroupCellRenderer';

const EmdRegistrationGrid = ({ rowData, onGridReady, gridApiRef }) => {
  // ============================================
  // 로우 그룹핑 설정 가이드
  // ============================================
  // 다른 Grid 컴포넌트에서 로우 그룹핑을 사용하려면:
  // 
  // 1. columnDefs에서 그룹핑할 컬럼에 다음 설정 추가:
  //    - context: { group: true, groupLevel: 0 }  // groupLevel은 0부터 시작 (0, 1, 2, ...)
  //    - valueGetter: GridUtils.groupValueGetter   // 그룹 컬럼용 valueGetter
  //
  // 2. rowGroupingSetup을 통해 그룹핑 설정:
  //    - GridUtils.setupRowGrouping({ columnDefs, rowData, autoExpandAll }) 호출
  //
  // 3. useRowGrouping hook으로 상태 관리:
  //    - const { collapsedRows, toggleRow, toggleRowRef } = GridUtils.useRowGrouping(initialCollapsedRows)
  //
  // 4. columnsWithHeaders에서 그룹 컬럼에 GroupCellRenderer 설정:
  //    - cellRenderer: GroupCellRenderer
  //    - cellRendererParams: { collapsedRows, toggleRow }
  //    - context: { ...col.context, level: groupLevel, toggleRowRef }
  //
  // 5. filteredRowData 생성:
  //    - buildFilteredRowData(collapsedRows)를 사용하여 계층 구조 데이터 생성
  //
  // 6. AgGridReact에 설정:
  //    - columnDefs={columnsWithHeaders}
  //    - rowData={filteredRowData}
  //    - getRowId={getRowId}
  // ============================================

  // 공통 editable 함수: 그룹 행이 아닌 실제 데이터 행만 편집 가능
  const isDataRowEditable = (params) => {
    return params.data && !params.data.isGroup;
  };

  // ============================================
  // 1. columnDefs 설정 - 그룹핑할 컬럼에 context.group: true, groupLevel 지정
  // ============================================
  // 예시:
  // - { field: 'sidoName', context: { group: true, groupLevel: 0 }, valueGetter: GridUtils.groupValueGetter }
  // - { field: 'sigunguName', context: { group: true, groupLevel: 1 }, valueGetter: GridUtils.groupValueGetter }
  // ============================================
  const [columnDefs, setColumnDefs] = useState(() => {
    const initialCols = [
      { 
        field: 'sidoName', 
        headerName: '시', 
        context: { group: true, groupLevel: 0 },  // 그룹핑 컬럼: groupLevel 0
        width: 150,
        valueGetter: GridUtils.groupValueGetter   // 그룹 컬럼용 valueGetter
      },
      { 
        field: 'sigunguName', 
        headerName: '군/구', 
        context: { group: true, groupLevel: 1 },  // 그룹핑 컬럼: groupLevel 1
        width: 150,
        valueGetter: GridUtils.groupValueGetter   // 그룹 컬럼용 valueGetter
      },
      { 
        field: 'seq', 
        headerName: '순번', 
        width: 150,
        valueGetter: GridUtils.seqValueGetter
      },
      { field: 'emdName', headerName: '동', width: 120 },
      { field: 'personName', headerName: '이름', sortable: true, filter: true, width: 120 },
      { field: 'emdCode', headerName: '읍면동 코드', sortable: true, filter: true, width: 150 }
    ];
    
    // 주소 컬럼들 추가 (초기 1~5는 제거 불가능, removable 플래그 없음)
    const addressColumns = Array.from({ length: 5 }, (_, index) => ({
      field: `address${index + 1}`,
      headerName: `상세주소${index + 1}`,
      sortable: true,
      filter: true,
      editable: isDataRowEditable,
      width: 150
    }));
    
    return [...initialCols, ...addressColumns];
  });

  // 주소 컬럼 설정
  const addressColumnPrefix = 'address';
  const maxAddressColumns = 10;
  
  // ============================================
  // 2. 로우 그룹핑 설정
  // ============================================
  // autoExpandAll: 초기 로드 시 모든 그룹을 펼칠지 여부 (true: 모두 펼침, false: 모두 접음)
  // ============================================
  const autoExpandAll = true; // expand 안되게 설정하려면 false

  // ============================================
  // 3. 로우 그룹핑 설정 통합 처리
  // ============================================
  // GridUtils.setupRowGrouping()을 호출하여 다음을 자동으로 처리:
  // - hierarchyLevels: 그룹핑할 컬럼들 추출 (group: true인 컬럼들)
  // - processedRowData: rowData에 groupHierarchy 추가
  // - initialCollapsedRows: 초기 접힌 그룹 목록 (autoExpandAll에 따라 결정)
  // - getRowId: AG Grid용 row ID 생성 함수
  // - buildFilteredRowData: collapsedRows에 따라 계층 구조 데이터 생성 함수
  // ============================================
  const rowGroupingSetup = useMemo(() => {
    return GridUtils.setupRowGrouping({
      columnDefs,
      rowData,
      autoExpandAll
    });
  }, [columnDefs, rowData, autoExpandAll]);

  const { hierarchyLevels, initialCollapsedRows, getRowId, buildFilteredRowData } = rowGroupingSetup;
  
  // ============================================
  // 4. 로우 그룹핑 상태 관리 Hook
  // ============================================
  // useRowGrouping hook을 사용하여 다음을 관리:
  // - collapsedRows: 현재 접힌 그룹 ID 배열
  // - toggleRow: 그룹 expand/collapse 토글 함수
  // - toggleRowRef: toggleRow를 ref로 저장 (GroupCellRenderer에서 접근용)
  // initialCollapsedRows가 변경되면 자동으로 collapsedRows 초기화
  // ============================================
  const { collapsedRows, toggleRow, toggleRowRef } = GridUtils.useRowGrouping(initialCollapsedRows);

  // 주소 컬럼 생성 함수 (추가되는 컬럼 6~10은 removable: true로 설정)
  const createAddressColumns = useCallback((count, startIndex = 1) => {
    return Array.from({ length: count }, (_, index) => ({
      field: `${addressColumnPrefix}${startIndex + index}`,
      headerName: `상세주소${startIndex + index}`,
      sortable: true,
      filter: true,
      editable: isDataRowEditable,
      width: 150,
      context: {
        removable: true // 추가된 컬럼(6~10)만 제거 가능
      }
    }));
  }, [addressColumnPrefix, isDataRowEditable]);

  // 현재 주소 컬럼 개수 계산
  const currentAddressColumnCount = useMemo(() => {
    return columnDefs.filter(column => column.field?.startsWith(addressColumnPrefix)).length;
  }, [columnDefs, addressColumnPrefix]);

  // 추가 가능한 컬럼 목록 - 동적으로 생성
  const availableColumns = useMemo(() => {
    const remaining = maxAddressColumns - currentAddressColumnCount;

    if (remaining <= 0) {
      return [];
    }

    return createAddressColumns(remaining, currentAddressColumnCount + 1);
  }, [currentAddressColumnCount, maxAddressColumns, createAddressColumns]);

  // 기본 컬럼 설정
  const defaultColDef = useMemo(() => ({
    flex: 1,
    minWidth: 100,
    resizable: true
  }), []);


  // 다음 컬럼 추가
  const addNextColumn = useCallback(() => {
    setColumnDefs(previousColumns => {
      const nextColumn = availableColumns.find(
        column => !previousColumns.find(existingColumn => existingColumn.field === column.field)
      );

      if (nextColumn) {
        return [...previousColumns, nextColumn];
      }

      return previousColumns;
    });
  }, [availableColumns]);

  // 마지막 컬럼 제거 (removable: true인 컬럼만 제거 가능 - 추가된 6~10 컬럼)
  const removeLastColumn = useCallback(() => {
    setColumnDefs(previousColumns => {
      const lastColumn = previousColumns[previousColumns.length - 1];

      if (lastColumn?.context?.removable) {
        return previousColumns.slice(0, -1);
      }

      return previousColumns;
    });
  }, []);

  // 커스텀 헤더 컴포넌트 (useCallback으로 감싸서 최신 상태 참조)
  const CustomHeader = useCallback((props) => {
    const isLastColumn = props.column.getColId() === columnDefs[columnDefs.length - 1].field;
    const lastColumn = columnDefs[columnDefs.length - 1];
    const hasRemovableColumns = columnDefs.length > 0 && lastColumn?.context?.removable === true;
    const hasMoreColumns = availableColumns.length > 0;

    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
        <span>{props.displayName}</span>
        {isLastColumn && (
          <div style={{ display: 'flex', gap: '2px' }}>
            {hasRemovableColumns && (
              <button
                onClick={removeLastColumn}
                style={{
                  padding: '2px 6px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px'
                }}
                title="컬럼 제거"
              >
                -
              </button>
            )}
            {hasMoreColumns && (
              <button
                onClick={addNextColumn}
                style={{
                  padding: '2px 6px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px'
                }}
                title="컬럼 추가"
              >
                +
              </button>
            )}
          </div>
        )}
      </div>
    );
  }, [columnDefs, availableColumns, removeLastColumn, addNextColumn]);

  // ============================================
  // 5. 컬럼 정의에 GroupCellRenderer 설정
  // ============================================
  // 그룹핑된 컬럼들에 GroupCellRenderer를 설정하고 필요한 파라미터 전달:
  // - cellRenderer: GroupCellRenderer (expand/collapse 아이콘 렌더링)
  // - cellRendererParams: { collapsedRows, toggleRow } (상태와 토글 함수 전달)
  // - context: { ...col.context, level: groupLevel, toggleRowRef } (컬럼 레벨과 ref 전달)
  // ============================================
  const columnsWithHeaders = useMemo(() => {
    // Set 사용으로 includes() 성능 최적화
    const hierarchyFieldsSet = new Set(hierarchyLevels.map(level => level.field));

    // 공통 파라미터 객체 생성 (중복 제거)
    const commonParams = {
      collapsedRows,  // 현재 접힌 그룹 목록
      toggleRow       // 그룹 토글 함수
    };

    return columnDefs.map((column) => {
      // 계층 레벨 컬럼들에 GroupCellRenderer와 최신 collapsedRows, toggleRow 전달
      if (hierarchyFieldsSet.has(column.field)) {
        const groupLevel = column.context?.groupLevel;
        return {
          ...column,
          cellRenderer: GroupCellRenderer,  // 그룹 셀 렌더러 설정
          context: {
            ...column.context,
            level: groupLevel,              // 컬럼 레벨 전달
            field: column.field,
            toggleRowRef: toggleRowRef      // ref 전달 (fallback용)
          },
          cellRendererParams: commonParams  // collapsedRows, toggleRow 전달
        };
      }
      // 주소 컬럼들에만 커스텀 헤더 적용
      if (column.field?.startsWith(addressColumnPrefix)) {
        return { ...column, headerComponent: CustomHeader };
      }
      return column;
    });
  }, [columnDefs, GroupCellRenderer, collapsedRows, toggleRow, hierarchyLevels, addressColumnPrefix, toggleRowRef, CustomHeader]);

  // ============================================
  // 6. 계층 구조로 데이터 변환 및 필터링
  // ============================================
  // collapsedRows 상태에 따라 실제로 표시될 계층 구조 데이터 생성
  // buildFilteredRowData는 setupRowGrouping에서 반환된 함수
  // collapsedRows가 변경될 때마다 필터링된 데이터 재생성
  // ============================================
  const filteredRowData = useMemo(() => {
    return buildFilteredRowData(collapsedRows);
  }, [buildFilteredRowData, collapsedRows]);

  // gridApiRef를 AG Grid ref로 직접 사용
  // gridApiRef는 부모로부터 받은 ref이므로 직접 사용

  // 그리드 준비 완료 핸들러
  const handleGridReady = useCallback((params) => {
    // 부모로부터 전달받은 gridApiRef에 API 설정
    if (gridApiRef) {
      if (typeof gridApiRef === 'function') {
        gridApiRef(params.api);
      } else if (gridApiRef.current !== undefined) {
        gridApiRef.current = params.api;
      }
    }
    
    if (onGridReady) {
      onGridReady(params);
    }
  }, [gridApiRef, onGridReady]);

  // 셀 값 변경 핸들러: 편집 시 해당 행 선택
  const handleCellValueChanged = useCallback((params) => {
    // 편집된 행 선택
    if (params.node && params.api) {
      params.node.setSelected(true);
    }
  }, []);

  return (
    <div className="ag-theme-alpine" style={{ height: 500, width: '100%' }}>
      <AgGridReact
        ref={gridApiRef}
        theme='legacy'
        modules={[AllCommunityModule]}
        columnDefs={columnsWithHeaders}
        rowData={filteredRowData}
        defaultColDef={defaultColDef}
        rowSelection={{ 
          mode: 'multiRow',
          selectionOptions: {
            isRowSelectable: (node) => {
              // 그룹 로우는 선택 불가 (isGroup 속성으로 확인)
              return node.data && !node.data.isGroup;
            }
          }
        }}
        onSelectionChanged={(params) => {
          // 선택 변경 시 그룹 로우 선택 제거 (isRowSelectable이 작동하지 않는 경우 대비)
          if (params.api) {
            const selectedNodes = params.api.getSelectedNodes();
            selectedNodes.forEach(node => {
              if (node.data?.isGroup) {
                node.setSelected(false, false, true); // suppressFinishActions: true로 깜빡임 최소화
              }
            });
          }
        }}
        animateRows={true}
        pagination={true}
        paginationPageSize={50}
        onGridReady={handleGridReady}
        onCellValueChanged={handleCellValueChanged}
        context={{                        // 전역 context (선택사항, GroupCellRenderer가 context에서도 접근 가능)
          toggleRowRef: toggleRowRef,
          collapsedRows: collapsedRows,
          toggleRow: toggleRow
        }}
        getRowId={getRowId}              // 그룹 행과 데이터 행의 ID 생성 함수
      />
    </div>
  );
};

export default EmdRegistrationGrid;
