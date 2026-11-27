import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import L00 from './pages/lectures/L00'
import L01 from './pages/lectures/L01'
import L02 from './pages/lectures/L02'
import L03 from './pages/lectures/L03'
import L04 from './pages/lectures/L04'
import L05 from './pages/lectures/L05'
import L06 from './pages/lectures/L06'
import L07 from './pages/lectures/L07'
import L08 from './pages/lectures/L08'
import L09 from './pages/lectures/L09'
import L10 from './pages/lectures/L10'
import L11 from './pages/lectures/L11'
import Comb from './pages/notes/Comb'
import Perm from './pages/notes/Perm'
import Runtime from './pages/notes/Runtime'
import AvlInv from './pages/notes/AvlInv'
import MergeInv from './pages/notes/MergeInv'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="lecture/00" element={<L00 />} />
        <Route path="lecture/01" element={<L01 />} />
        <Route path="lecture/02" element={<L02 />} />
        <Route path="lecture/03" element={<L03 />} />
        <Route path="lecture/04" element={<L04 />} />
        <Route path="lecture/05" element={<L05 />} />
        <Route path="lecture/06" element={<L06 />} />
        <Route path="lecture/07" element={<L07 />} />
        <Route path="lecture/08" element={<L08 />} />
        <Route path="lecture/09" element={<L09 />} />
        <Route path="lecture/10" element={<L10 />} />
        <Route path="lecture/11" element={<L11 />} />
        <Route path="note/combinations" element={<Comb />} />
        <Route path="note/permutations" element={<Perm />} />
        <Route path="note/running-times" element={<Runtime />} />
        <Route path="note/avl-inversions" element={<AvlInv />} />
        <Route path="note/merge-inversions" element={<MergeInv />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
