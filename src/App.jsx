/* eslint-disable */

import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import './App.css';
import EmdRegistration from './components/EmdRegistration';

function App() {
  return (
    <BrowserRouter>
      <div className='App'>
        <div className='black-nav'>
          <h4>ReactBlog</h4>
          <nav>
            <Link to="/" style={{ marginRight: '15px', color: 'white' }}>홈</Link>
            <Link to="/emd-registration" style={{ color: 'white' }}>읍면동 등록</Link>
          </nav>
        </div>

        <Routes>
          <Route path="/" element={<BlogHome />} />
          <Route path="/emd-registration" element={<EmdRegistration />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

function BlogHome() {
  const post = '역삼 우동 맛집';
  const [title, setTitle] = useState(['남자 코트 추천', '역삼 우동 맛집', '파이썬 독학']);
  const [따봉, 따봉변경] = useState([0, 0, 0]);
  const [modal, setModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [inputValue, setInputValue] = useState('');

  return (
    <div>
      <button onClick={ () => {
        const copyTitle = [...title];
        setTitle(copyTitle.sort());
      }}>가나다순정렬</button>

      <button onClick={ () => {
        const copy = [...title];
        copy[0] = '여자 코트 추천';
        setTitle(copy);
      }}>글수정</button>

      {
        title.map(function(element, index) {
          return (
            <div className='list' key={index}>
              <h4 onClick={ (e)=>{ setModalTitle(element); setModal(!modal); }}>{ element }
                <span onClick={ ()=>{
                  const copy따봉 = [...따봉];
                  copy따봉[index]++;
                  따봉변경(copy따봉);
                }}>👍
                </span>
                { 따봉[index] }
                <button onClick={ (e)=>{
                  e.stopPropagation();
                  const newValue = [...title];
                  newValue.pop(index);
                  setTitle(newValue);
                }}>삭제
                </button>
              </h4>
              <p>2월 17일 발행</p>
            </div>
          );
        })
      }

      <input onChange={ (event)=> {
        setInputValue(event.target.value);
      }}></input>

      <button onClick={ () => {
        const titleArray = [...title];
        titleArray.unshift(inputValue);
        setTitle(titleArray);
      }}>버튼</button>

      {
        modal ? <Modal title={ modalTitle } /> : null
      }
    </div>
  );
}

function Modal(props) {
  return (
    <div className="modal">
      <h4>{ props.title }</h4>
      <p>날짜</p>
      <p>상세내용</p>
      <button>글수정</button>
    </div>
  );
}

export default App
