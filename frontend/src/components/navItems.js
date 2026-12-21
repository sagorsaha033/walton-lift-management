import {
  LayoutDashboard,
  FileText,
  Award,
  FolderKanban,
  ListChecks,
  Users,
  BarChart3,
  ScrollText,
} from 'lucide-react'

export const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tenders', label: 'Tenders', icon: FileText },
  { to: '/awards', label: 'Awards & Work Orders', icon: Award },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/milestones', label: 'Milestones', icon: ListChecks },
  { to: '/employees', label: 'Employees', icon: Users, roles: ['Admin'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['Admin', 'Manager'] },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText, roles: ['Admin'] },
]