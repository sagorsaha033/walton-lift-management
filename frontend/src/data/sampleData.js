export const tenderStats = [
  { key: 'total', label: 'Total Tenders', value: 128, tone: 'blue' },
  { key: 'upcoming', label: 'Upcoming Tenders', value: 14, tone: 'amber' },
  { key: 'submitted', label: 'Submitted Tenders', value: 31, tone: 'blue' },
  { key: 'won', label: 'Won Tenders', value: 22, tone: 'green' },
  { key: 'lost', label: 'Lost Tenders', value: 37, tone: 'red' },
]

export const projectStats = [
  { key: 'total', label: 'Total Projects', value: 26, tone: 'blue' },
  { key: 'upcoming', label: 'Upcoming Projects', value: 4, tone: 'amber' },
  { key: 'running', label: 'Running Projects', value: 11, tone: 'blue' },
  { key: 'completed', label: 'Completed Projects', value: 8, tone: 'green' },
  { key: 'onHold', label: 'On-Hold Projects', value: 3, tone: 'amber' },
  { key: 'overdue', label: 'Overdue Milestones', value: 6, tone: 'red' },
]

export const tenderStatusChart = [
  { name: 'Upcoming', value: 14, color: '#f59e0b' },
  { name: 'Under Review', value: 9, color: '#a855f7' },
  { name: 'Preparing Bid', value: 7, color: '#0ea5e9' },
  { name: 'Submitted', value: 31, color: '#1d4ed8' },
  { name: 'Won', value: 22, color: '#16a34a' },
  { name: 'Lost', value: 37, color: '#dc2626' },
  { name: 'Not Participated', value: 8, color: '#94a3b8' },
]

export const projectStatusChart = [
  { name: 'Upcoming', value: 4, color: '#f59e0b' },
  { name: 'Planning', value: 2, color: '#0ea5e9' },
  { name: 'Running', value: 11, color: '#1d4ed8' },
  { name: 'On Hold', value: 3, color: '#a855f7' },
  { name: 'Completed', value: 8, color: '#16a34a' },
]

export const monthlyTenders = [
  { month: 'Jul', submitted: 5, won: 2 },
  { month: 'Aug', submitted: 6, won: 3 },
  { month: 'Sep', submitted: 4, won: 1 },
  { month: 'Oct', submitted: 7, won: 4 },
  { month: 'Nov', submitted: 5, won: 2 },
  { month: 'Dec', submitted: 4, won: 3 },
]

export const monthlyProgress = [
  { month: 'Jul', progress: 38 },
  { month: 'Aug', progress: 44 },
  { month: 'Sep', progress: 49 },
  { month: 'Oct', progress: 57 },
  { month: 'Nov', progress: 63 },
  { month: 'Dec', progress: 68 },
]

export const upcomingDeadlines = [
  { id: 'TND-2026-0121', title: 'Passenger Lifts, District Hospital', org: 'Ministry of Health', date: '2026-12-24', status: 'Preparing Bid' },
  { id: 'TND-2026-0124', title: 'Supply & Install 4 Lifts, Admin Building', org: 'Public Works Dept.', date: '2026-12-28', status: 'Ready for Submission' },
  { id: 'TND-2026-0127', title: 'Lift Installation, University Hall', org: 'City University', date: '2027-01-03', status: 'Under Review' },
  { id: 'TND-2026-0130', title: 'Goods Lift, Warehouse Complex', org: 'Metro Logistics Ltd.', date: '2027-01-07', status: 'Upcoming' },
]

export const upcomingMilestones = [
  { project: 'Central Hospital Lifts', milestone: 'Delivery', date: '2026-12-26', status: 'In Progress' },
  { project: 'Admin Tower Phase 2', milestone: 'Installation', date: '2026-12-30', status: 'Delayed' },
  { project: 'City Mall Escalator Link', milestone: 'Factory Inspection', date: '2027-01-05', status: 'Not Started' },
  { project: 'Airport Staff Block', milestone: 'Drawing Approval', date: '2027-01-08', status: 'In Progress' },
]

export const recentTenderActivity = [
  { text: 'TND-2026-0118 status changed to Submitted', by: 'Rahim Uddin', time: '2 hours ago' },
  { text: 'TND-2026-0115 marked as Won', by: 'Sagor Saha', time: 'Yesterday' },
  { text: 'New tender TND-2026-0130 created', by: 'Nusrat Jahan', time: 'Yesterday' },
  { text: 'TND-2026-0109 marked as Lost', by: 'Rahim Uddin', time: '2 days ago' },
]

export const recentProjectUpdates = [
  { text: 'Central Hospital Lifts: Delivery set to 70%', by: 'Karim Hossain', time: '3 hours ago' },
  { text: 'Admin Tower Phase 2: Installation marked Delayed', by: 'Nusrat Jahan', time: 'Yesterday' },
  { text: 'Airport Staff Block: Drawing Approval started', by: 'Karim Hossain', time: '2 days ago' },
  { text: 'City Mall Link: project created from award WO-0042', by: 'Sagor Saha', time: '3 days ago' },
]