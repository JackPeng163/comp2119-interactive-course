export type Group = 'slide' | 'note'

export interface Lecture {
  id: string
  route: string
  title: string
  enTitle: string
  group: Group
  number: string
  keywords: string[]
  summary: string
}

export const lectures: Lecture[] = [
  {
    id: 's00', route: '/lecture/00', title: '算法与学科入门', enTitle: 'Introduction to Algorithms',
    group: 'slide', number: '00', keywords: ['算法 Algorithm', '问题 Problem', '正确性 Correctness'],
    summary: '什么是算法、如何描述算法，以及算法学科的研究方式。',
  },
  {
    id: 's01', route: '/lecture/01', title: '递归', enTitle: 'Recursion',
    group: 'slide', number: '01', keywords: ['递归 Recursion', '归纳 Induction', '递推 Recurrence'],
    summary: '递归三要素、递归树、阶乘与 Fibonacci 的代价分析。',
  },
  {
    id: 's02', route: '/lecture/02', title: '算法分析', enTitle: 'Analysis of Algorithms',
    group: 'slide', number: '02', keywords: ['渐近分析 Asymptotics', '大 O Big-O', '增长阶 Growth Rate'],
    summary: '渐近记号、常见时间复杂度与增长率的比较。',
  },
  {
    id: 's03', route: '/lecture/03', title: '数据结构', enTitle: 'Data Structures',
    group: 'slide', number: '03', keywords: ['数组 Array', '链表 Linked List', '栈 Stack', '队列 Queue'],
    summary: '线性数据结构的表示方式、操作代价与取舍。',
  },
  {
    id: 's04', route: '/lecture/04', title: '哈希', enTitle: 'Hashing',
    group: 'slide', number: '04', keywords: ['哈希表 Hash Table', '冲突 Collision', '装载因子 Load Factor'],
    summary: '哈希函数、冲突处理、开放寻址与分离链接。',
  },
  {
    id: 's05', route: '/lecture/05', title: '树', enTitle: 'Trees',
    group: 'slide', number: '05', keywords: ['树 Tree', '二叉树 Binary Tree', '遍历 Traversal'],
    summary: '树的基本术语、二叉树性质与遍历顺序。',
  },
  {
    id: 's06', route: '/lecture/06', title: '查找', enTitle: 'Searching',
    group: 'slide', number: '06', keywords: ['线性查找 Linear Search', '二分查找 Binary Search', '插值查找 Interpolation'],
    summary: '查找算法族、二分查找的边界与复杂度。',
  },
  {
    id: 's07', route: '/lecture/07', title: '二叉搜索树', enTitle: 'Binary Search Trees',
    group: 'slide', number: '07', keywords: ['BST', '插入 Insert', '删除 Delete', '中序遍历 Inorder'],
    summary: 'BST 的性质与插入、查找、删除操作的可视化。',
  },
  {
    id: 's08', route: '/lecture/08', title: '平衡树', enTitle: 'Balanced Trees',
    group: 'slide', number: '08', keywords: ['AVL 树', '旋转 Rotation', '红黑树 Red-Black Tree'],
    summary: 'AVL 失衡判定、四种旋转与平衡代价。',
  },
  {
    id: 's09', route: '/lecture/09', title: '排序 I', enTitle: 'Sorting I',
    group: 'slide', number: '09', keywords: ['插入排序 Insertion Sort', '选择排序 Selection Sort', '归并排序 Merge Sort'],
    summary: '基础排序算法与分治排序的逐步演示。',
  },
  {
    id: 's10', route: '/lecture/10', title: '排序 II', enTitle: 'Sorting II',
    group: 'slide', number: '10', keywords: ['快速排序 Quicksort', '堆排序 Heapsort', '基数排序 Radix Sort'],
    summary: '高级排序算法、划分策略与稳定性。',
  },
  {
    id: 's11', route: '/lecture/11', title: '哈夫曼编码', enTitle: 'Huffman Coding',
    group: 'slide', number: '11', keywords: ['前缀码 Prefix Code', '哈夫曼树 Huffman Tree', '贪心 Greedy'],
    summary: '用贪心构造最优前缀码及编码/解码过程。',
  },
  {
    id: 'n01a', route: '/note/combinations', title: '组合', enTitle: 'Combinations',
    group: 'note', number: 'N1a', keywords: ['组合 Combination', '二项式系数 Binomial Coefficient'],
    summary: '组合数与二项式定理的交互理解。',
  },
  {
    id: 'n01b', route: '/note/permutations', title: '排列', enTitle: 'Permutations',
    group: 'note', number: 'N1b', keywords: ['排列 Permutation', '阶乘 Factorial'],
    summary: '排列计数与枚举顺序的交互演示。',
  },
  {
    id: 'n02', route: '/note/running-times', title: '典型运行时间', enTitle: 'Typical Running Times',
    group: 'note', number: 'N2', keywords: ['运行时间 Running Time', '输入规模 Input Size', '对数 Logarithm'],
    summary: '常见增长函数的数值对照与直观比较。',
  },
  {
    id: 'n09', route: '/note/avl-inversions', title: 'AVL 与逆序对', enTitle: 'AVL Trees & Inversions',
    group: 'note', number: 'N9', keywords: ['AVL 树', '逆序对 Inversion', '平衡 Balance'],
    summary: '平衡树如何支撑逆序对统计。',
  },
  {
    id: 'n10', route: '/note/merge-inversions', title: '归并排序与逆序对', enTitle: 'Merge Sort & Inversions',
    group: 'note', number: 'N10', keywords: ['归并排序 Merge Sort', '逆序对 Inversion', '分治 Divide & Conquer'],
    summary: '在归并过程中计数逆序对的完整推演。',
  },
]

export const slideLectures = lectures.filter((l) => l.group === 'slide')
export const noteLectures = lectures.filter((l) => l.group === 'note')

export function neighbours(route: string) {
  const i = lectures.findIndex((l) => l.route === route)
  return {
    prev: i > 0 ? lectures[i - 1] : undefined,
    next: i >= 0 && i < lectures.length - 1 ? lectures[i + 1] : undefined,
  }
}
