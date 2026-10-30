// Темы блока 3 = группы уроков React (1–18). По ним строится вся аналитика.
export const TOPICS = [
  { id: 'r01', lesson: 'React 1–2', title: 'JSX, компоненты и props', hint: 'компонент-функция, правила JSX, условия, props, children, колбэк родителю, CSS Modules' },
  { id: 'r02', lesson: 'React 3', title: 'Состояние: useState', hint: 'useState, события, prev =>, копии массивов и объектов' },
  { id: 'r03', lesson: 'React 4', title: 'Списки и ключи', hint: 'map → JSX, key, фильтр как вычисление, удалить и изменить элемент' },
  { id: 'r04', lesson: 'React 5', title: 'Эффекты и загрузка данных', hint: 'useEffect, массив зависимостей, loading / error, r.ok, очистка' },
  { id: 'r05', lesson: 'React 6', title: 'Управляемые формы', hint: 'value + onChange, checkbox и select, onSubmit, форма одним объектом' },
  { id: 'r06', lesson: 'React 7', title: 'React Router', hint: 'Routes, Link, Layout и Outlet, useParams, useNavigate' },
  { id: 'r07', lesson: 'React 9', title: 'Context API', hint: 'createContext, Provider, useContext, свой хук, когда нужен контекст' },
  { id: 'r08', lesson: 'React 10', title: 'useRef и оптимизация', hint: 'useRef, useMemo, memo, useCallback, отложенный поиск, сначала измерь' },
  { id: 'r09', lesson: 'React 11–12', title: 'Redux Toolkit', hint: 'три правила, dispatch → reducer → store, createSlice, useSelector' },
  { id: 'r10', lesson: 'React 13', title: 'createAsyncThunk', hint: 'pending / fulfilled / rejected, extraReducers, rejectWithValue' },
  { id: 'r11', lesson: 'React 14', title: 'Свои хуки, порталы, Error Boundary', hint: 'правила хуков, useFetch, createPortal, границы ошибок' },
  { id: 'r12', lesson: 'React 15–16', title: 'TanStack Query', hint: 'useQuery, queryKey, кэш и свежесть, enabled, мутации и инвалидация' },
  { id: 'r13', lesson: 'React 8, 17–18', title: 'Проект: MVP и командная работа', hint: 'где живут данные, Definition of Done, сборка и публикация' },
];
