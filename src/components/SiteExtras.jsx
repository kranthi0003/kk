import React from 'react'

import MatrixEasterEgg from './KonamiEasterEgg'
import MathBackdrop from './MathBackdrop'
import SandboxSection from './SandboxSection'
import Guestbook from './Guestbook'

import Sidecar from './Sidecar'
import F1Banner from './F1Banner'
import CricketButton from './CricketButton'
import MusicButton from './MusicButton'
import CookingButton from './CookingButton'
import {
  MoviesRailButton,
  PhotographyRailButton,
  BrandsRailButton,
  OmscsRailButton,
  StocksRailButton,
  CryptoRailButton,
  SpaceRailButton,
  EbcRailButton,
} from './RailButtons'
import RailGravity from './RailGravity'
import BallGame from './BallGame'

import VisitorTracker from './VisitorTracker'
import VisitorCount from './VisitorCount'
import GhostCursors from './GhostCursors'
import AdminDashboard from './AdminDashboard'
import Changelog from './Changelog'
import QRvCard from './QRvCard'
import SpeedTest from './SpeedTest'
import ShareCard from './ShareCard'
import MemeGenerator from './MemeGenerator'
import DevCalc from './DevCalc'
import CarbonCalc from './CarbonCalc'
import SalaryCalc from './SalaryCalc'
import CodeBrowser from './CodeBrowser'
import LiveChat from './LiveChat'
import CryptoDashboard from './CryptoDashboard'
import DevNet from './DevNet'
import ServiceStatus from './ServiceStatus'
import SystemStatus from './SystemStatus'
import CronSchedule from './ActionsTools'

export function ExtraSandbox() {
  return <div className="section-animate" data-flow-soft=""><SandboxSection /></div>
}

export function ExtraGuestbook() {
  return <div className="section-animate"><Guestbook /></div>
}

export function ExtraBackdrop() {
  return (
    <>
      <MathBackdrop />
      {/* Purely decorative; invisible unless html.disco is set. */}
      <div className="disco-lights" aria-hidden="true">
        <span className="disco-beams" />
        <span className="disco-speckles" />
        <span className="disco-beat" />
        <span className="disco-blinders" />
      </div>
    </>
  )
}

export default function SiteExtras({ matrixActive, onMatrixComplete }) {
  const [toysOn, setToysOn] = React.useState(() => {
    try { return localStorage.getItem('rail_toys') === '1' } catch { return false }
  })

  React.useEffect(() => {
    const onToggle = () => {
      setToysOn(prev => {
        const next = !prev
        try { localStorage.setItem('rail_toys', next ? '1' : '0') } catch {}
        return next
      })
    }
    window.addEventListener('toggle-rail-toys', onToggle)
    return () => window.removeEventListener('toggle-rail-toys', onToggle)
  }, [])

  return (
    <>
      <MatrixEasterEgg active={matrixActive} onComplete={onMatrixComplete} />

      <Sidecar />
      {toysOn && (
        <>
          <F1Banner />
          <CricketButton />
          <MusicButton />
          <CookingButton />
          <MoviesRailButton />
          <PhotographyRailButton />
          <BrandsRailButton />
          <OmscsRailButton />
          <StocksRailButton />
          <CryptoRailButton />
          <SpaceRailButton />
          <EbcRailButton />
          <RailGravity />
          <BallGame />
        </>
      )}

      <VisitorTracker />
      <VisitorCount />
      <GhostCursors />
      <AdminDashboard />
      <Changelog />
      <QRvCard />
      <SpeedTest />
      <ShareCard />
      <MemeGenerator />
      <DevCalc />
      <CarbonCalc />
      <SalaryCalc />
      <CodeBrowser />
      <LiveChat />
      <CryptoDashboard />
      <DevNet />
      <ServiceStatus />
      <SystemStatus />
      <CronSchedule />
    </>
  )
}
