import { emdData } from '../data/emdData';

/**
 * 읍면동 데이터 조회 서비스
 * 실제 프로젝트에서는 axios를 사용한 API 호출로 변경
 */
class EmdService {
  /**
   * 검색 조건에 따라 읍면동 데이터 조회
   * @param {Object} params - 검색 파라미터
   * @param {string} params.sidoName - 시도명
   * @param {string} params.sigunguName - 시군구명
   * @param {string} params.emdName - 읍면동명
   * @returns {Promise<Array>} 조회된 데이터 배열
   */
  async getEmdList(params = {}) {
    // 실제 API 호출 시뮬레이션 (비동기 처리)
    return new Promise((resolve) => {
      setTimeout(() => {
        let filteredData = [...emdData];

        // 시도명 필터링
        if (params.sidoName && params.sidoName.trim()) {
          filteredData = filteredData.filter(item =>
            item.sidoName.includes(params.sidoName.trim())
          );
        }

        // 시군구명 필터링
        if (params.sigunguName && params.sigunguName.trim()) {
          filteredData = filteredData.filter(item =>
            item.sigunguName.includes(params.sigunguName.trim())
          );
        }

        // 읍면동명 필터링
        if (params.emdName && params.emdName.trim()) {
          filteredData = filteredData.filter(item =>
            item.emdName.includes(params.emdName.trim())
          );
        }

        // groupHierarchy는 그리드 컴포넌트에서 동적으로 생성하므로 여기서는 그대로 반환

        console.log('조회 파라미터:', params);
        console.log('조회 결과:', filteredData.length, '건');

        resolve(filteredData);
      }, 300); // API 호출 딜레이 시뮬레이션
    });
  }

  /**
   * 전체 읍면동 데이터 조회
   * @returns {Promise<Array>} 전체 데이터 배열
   */
  async getAllEmdList() {
    return new Promise((resolve) => {
      setTimeout(() => {
        // groupHierarchy는 그리드 컴포넌트에서 동적으로 생성하므로 그대로 반환
        resolve(emdData);
      }, 300);
    });
  }

  /**
   * 읍면동 코드로 단건 조회
   * @param {string} emdCode - 읍면동 코드
   * @returns {Promise<Object|null>} 조회된 데이터 객체
   */
  async getEmdByCode(emdCode) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const result = emdData.find(item => item.emdCode === emdCode);
        resolve(result || null);
      }, 300);
    });
  }
}

// 싱글톤 인스턴스 생성
const emdService = new EmdService();

export default emdService;

/*
실제 프로젝트에서 axios 사용 예시:

import axios from 'axios';

class EmdService {
  constructor() {
    this.apiClient = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8080/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      }
    });
  }

  async getEmdList(params = {}) {
    try {
      const response = await this.apiClient.get('/emd/list', { params });
      return response.data;
    } catch (error) {
      console.error('읍면동 조회 실패:', error);
      throw error;
    }
  }

  async getAllEmdList() {
    try {
      const response = await this.apiClient.get('/emd/all');
      return response.data;
    } catch (error) {
      console.error('전체 읍면동 조회 실패:', error);
      throw error;
    }
  }

  async getEmdByCode(emdCode) {
    try {
      const response = await this.apiClient.get(`/emd/${emdCode}`);
      return response.data;
    } catch (error) {
      console.error('읍면동 단건 조회 실패:', error);
      throw error;
    }
  }
}

const emdService = new EmdService();
export default emdService;
*/
