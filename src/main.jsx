import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter} from 'react-router-dom';import App from './App.jsx';import {AuthProvider} from './lib/auth.jsx';import './index.css';
class EB extends React.Component{state={e:null};static getDerivedStateFromError(e){return{e}}render(){return this.state.e?<pre style={{color:'#fca5a5',padding:24,whiteSpace:'pre-wrap'}}>{String(this.state.e.stack||this.state.e)}</pre>:this.props.children}}
createRoot(document.getElementById('root')).render(<EB><BrowserRouter><AuthProvider><App/></AuthProvider></BrowserRouter></EB>);
