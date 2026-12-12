import { useOutletContext } from 'react-router'
import { Dashboard, DataHome, ResourceDetail, ResourceList } from './LogisticsResourcePages.jsx'
import { DocumentList, ReturnDocument, ReturnList } from './LogisticsDocumentPages.jsx'
import { ProfilePage } from './LogisticsProfilePages.jsx'
import { RequestDetail, RequestList } from './LogisticsLoanRequestPages.jsx'

export default function LogisticsWorkspacePage({ section }) {
  const outlet = useOutletContext()
  const routeSection = section || 'dashboard'
  const ctx = { ...outlet, requests: outlet.applications || [] }
  if (routeSection === 'dashboard') return <Dashboard ctx={ctx} />
  if (routeSection === 'data') return <DataHome />
  if (routeSection === 'rooms') return <ResourceList ctx={ctx} kind="room" />
  if (routeSection === 'inventory') return <ResourceList ctx={ctx} kind="inventory" />
  if (routeSection === 'room-detail') return <ResourceDetail ctx={ctx} kind="room" />
  if (routeSection === 'inventory-detail') return <ResourceDetail ctx={ctx} kind="inventory" />
  if (routeSection === 'applications') return <RequestList ctx={ctx} />
  if (routeSection === 'application-detail') return <RequestDetail ctx={ctx} />
  if (routeSection === 'documents') return <DocumentList ctx={ctx} />
  if (routeSection === 'document-detail') return <DocumentList ctx={ctx} detail />
  if (routeSection === 'return-document') return <ReturnDocument ctx={ctx} />
  if (routeSection === 'returns') return <ReturnList ctx={ctx} />
  if (routeSection === 'return-detail') return <ReturnList ctx={ctx} detail />
  const profileSection = routeSection.replace('profile-', '')
  return <ProfilePage ctx={ctx} section={profileSection === 'profile' ? 'profile' : profileSection} />
}
