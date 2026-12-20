import { createBrowserRouter, Navigate } from 'react-router'
import LoginPage from '../pages/auth/LoginPage.jsx'
import LogisticsWorkspacePage from '../pages/logistics/LogisticsWorkspacePage.jsx'
import LogisticsNotificationPage from '../pages/logistics/LogisticsNotificationPage.jsx'
import PeminjamHomePage from '../pages/peminjam/PeminjamHomePage.jsx'
import FskPage from '../pages/peminjam/FskPage.jsx'
import RecommendationPage from '../pages/peminjam/RecommendationPage.jsx'
import FppPage from '../pages/peminjam/FppPage.jsx'
import HistoryPage from '../pages/peminjam/HistoryPage.jsx'
import PeminjamWorkspacePage from '../pages/peminjam/PeminjamWorkspacePage.jsx'
import DocumentsPage from '../pages/peminjam/DocumentsPage.jsx'
import PeminjamProfilePage from '../pages/peminjam/PeminjamProfilePage.jsx'
import ApplicationConfirmationPage from '../pages/peminjam/ApplicationConfirmationPage.jsx'
import ApplicationReceivedPage from '../pages/peminjam/ApplicationReceivedPage.jsx'
import PembinaApprovalPage from '../pages/pembina/PembinaApprovalPage.jsx'
import LogistikLayout from '../components/layout/LogistikLayout.jsx'
import PeminjamLayout from '../components/layout/PeminjamLayout.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/auth" replace /> },
  { path: '/auth', element: <LoginPage /> },
  {
    path: '/peminjam',
    element: <PeminjamLayout />,
    children: [
      { index: true, element: <PeminjamHomePage /> },
      { path: 'pengajuan', element: <PeminjamWorkspacePage section="pengajuan" /> },
      { path: 'pengajuan/:id', element: <PeminjamWorkspacePage section="detail" /> },
      { path: 'riwayat', element: <HistoryPage /> },
      { path: 'profil', element: <PeminjamProfilePage section="profil" /> },
      { path: 'profil/notifikasi', element: <PeminjamProfilePage section="notifikasi" /> },
      { path: 'profil/bantuan', element: <PeminjamProfilePage section="bantuan" /> },
      { path: 'profil/tentang', element: <PeminjamProfilePage section="tentang" /> },
      { path: 'notifikasi', element: <PeminjamWorkspacePage section="notifikasi" /> },
      { path: 'notifikasi/:id', element: <PeminjamWorkspacePage section="notifikasi-detail" /> },
      { path: 'dokumen', element: <DocumentsPage /> },
      { path: 'dokumen/:id', element: <PeminjamWorkspacePage section="dokumen" /> },
      { path: 'ajukan', element: <FskPage /> },
      { path: 'ajukan/rekomendasi', element: <RecommendationPage /> },
      { path: 'ajukan/fpp', element: <FppPage /> },
      { path: 'ajukan/konfirmasi', element: <ApplicationConfirmationPage /> },
      { path: 'ajukan/diterima', element: <ApplicationReceivedPage /> },
    ],
  },
  {
    path: '/logistik',
    element: <LogistikLayout />,
    children: [
      { index: true, element: <LogisticsWorkspacePage section="dashboard" /> },
      { path: 'ruangan', element: <LogisticsWorkspacePage section="rooms" /> },
      { path: 'data', element: <LogisticsWorkspacePage section="data" /> },
      { path: 'ruangan/:id', element: <LogisticsWorkspacePage section="room-detail" /> },
      { path: 'inventaris', element: <LogisticsWorkspacePage section="inventory" /> },
      { path: 'inventaris/:id', element: <LogisticsWorkspacePage section="inventory-detail" /> },
      { path: 'pengajuan', element: <LogisticsWorkspacePage section="applications" /> },
      { path: 'pengajuan/:id', element: <LogisticsWorkspacePage section="application-detail" /> },
      { path: 'dokumen', element: <LogisticsWorkspacePage section="documents" /> },
      { path: 'dokumen/sbpg/:id', element: <LogisticsWorkspacePage section="return-document" /> },
      { path: 'dokumen/:id', element: <LogisticsWorkspacePage section="document-detail" /> },
      { path: 'pengembalian', element: <LogisticsWorkspacePage section="returns" /> },
      { path: 'pengembalian/:id', element: <LogisticsWorkspacePage section="return-detail" /> },
      { path: 'pemeriksaan', element: <LogisticsWorkspacePage section="returns" /> },
      { path: 'pemeriksaan/:id', element: <LogisticsWorkspacePage section="return-detail" /> },
      { path: 'profil', element: <LogisticsWorkspacePage section="profile" /> },
      { path: 'profil/informasi', element: <LogisticsWorkspacePage section="profile-info" /> },
      { path: 'profil/bantuan', element: <LogisticsWorkspacePage section="profile-help" /> },
      { path: 'profil/tentang', element: <LogisticsWorkspacePage section="profile-about" /> },
      { path: 'notifikasi', element: <LogisticsNotificationPage /> },
    ],
  },
  { path: '/pembina/approval/:token', element: <PembinaApprovalPage /> },
  { path: '*', element: <NotFoundPage /> },
])
