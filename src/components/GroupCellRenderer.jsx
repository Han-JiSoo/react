import React from 'react';

/**
 * 그룹 행 셀 렌더러 (확장/축소 아이콘 포함)
 * AG Grid Community에서 트리 그리드를 구현하기 위한 공통 셀 렌더러
 * 다른 그리드 컴포넌트에서도 재사용 가능
 */
export const GroupCellRenderer = (props) => {
  const { data, colDef, cellRendererParams } = props;

  // Early return: 데이터가 없거나 groupHierarchy가 없는 경우
  if (!data?.groupHierarchy) {
    return null;
  }

  // Early return: 실제 데이터 행은 그룹 컬럼에 값 표시 안 함
  if (!data.isGroup) {
    return null;
  }

  // toggleRow는 context의 toggleRowRef에서 가져오거나 cellRendererParams에서 가져옴
  const context = props.context || colDef.context || {};
  const toggleRowFromParams = cellRendererParams?.toggleRow;
  const toggleRowFromRef = context.toggleRowRef?.current;
  const toggleRow = toggleRowFromParams || toggleRowFromRef;
  
  // collapsedRows는 cellRendererParams에서 가져옴
  const collapsedRows = cellRendererParams?.collapsedRows || [];
  
  const columnLevel = colDef.context?.level ?? 0;
  const dataLevel = data.groupHierarchy.length;

  // 현재 컬럼 레벨과 데이터 레벨이 일치하지 않으면 표시 안 함
  const shouldShowValue = dataLevel === columnLevel + 1;

  if (!shouldShowValue) {
    return null;
  }

  const value = data.groupHierarchy[columnLevel];

  if (!value) {
    return null;
  }

  // 확장 가능 여부: 데이터 레벨이 컬럼 레벨보다 1 큰 경우
  const isExpandable = dataLevel - 1 === columnLevel;
  const rowId = data.groupHierarchy.join('|');
  const isExpanded = !collapsedRows.includes(rowId);

  const handleClick = (event) => {
    event.stopPropagation();
    event.preventDefault();

    if (isExpandable && toggleRow && typeof toggleRow === 'function') {
      toggleRow(rowId);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        cursor: isExpandable ? 'pointer' : 'default',
        width: '100%',
        height: '100%'
      }}
      onClick={handleClick}
    >
      {isExpandable ? (
        <span
          style={{
            cursor: 'pointer',
            marginRight: '5px',
            userSelect: 'none',
            width: '16px',
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 'bold'
          }}
        >
          {isExpanded ? '▼' : '▶'}
        </span>
      ) : (
        <span style={{ width: '21px', display: 'inline-block' }}></span>
      )}
      <span style={{ flex: 1 }}>{value}</span>
    </div>
  );
};

