'use client'

import React, { useState, useEffect, useRef } from 'react'

// --- MOCK DATA FOR SIMULATION ---
const AUDIT_STEPS = [
	'Spawning Sandbox',
	'Cloning Repo',
	'Analyzing Dependencies',
	'Static Analysis (SAST)',
	'Dynamic Analysis (DAST)',
	'Final Report',
]

const MOCK_LOGS = [
	{ type: 'cmd', text: '$ git clone repository...' },
	{
		type: 'info',
		text: '[INFO] Repository cloned successfully. 342 files found.',
	},
	{
		type: 'thought',
		text: '[AI THOUGHT] Found package.json. Checking for outdated or vulnerable dependencies...',
	},
	{ type: 'cmd', text: '$ npm audit --json' },
	{
		type: 'warn',
		text: '[WARN] 3 moderate vulnerabilities found in npm tree.',
	},
	{
		type: 'info',
		text: '[INFO] Starting Static Application Security Testing (SAST)...',
	},
	{ type: 'cmd', text: '$ gitleaks detect --source=.' },
	{
		type: 'error',
		text: '[CRITICAL] High entropy string detected. Possible hardcoded secret in /src/config.js!',
	},
	{
		type: 'thought',
		text: '[AI THOUGHT] Analyzing data flow in /api/users.ts for potential injection vectors...',
	},
	{
		type: 'warn',
		text: '[WARN] Unsanitized input detected in SQL query context.',
	},
	{
		type: 'info',
		text: '[INFO] Executing Dynamic Analysis (DAST) payload tests...',
	},
	{ type: 'info', text: '[INFO] Generating final vulnerability report...' },
	{ type: 'success', text: '[SUCCESS] Audit completed in 42.5s.' },
]

const MOCK_FINDINGS = [
	{
		id: 1,
		severity: 'CRITICAL',
		title: 'Hardcoded API Key',
		path: '/src/config.js',
		color: 'text-[#FF3131]',
		bg: 'bg-[#FF3131]/10',
		border: 'border-[#FF3131]/30',
	},
	{
		id: 2,
		severity: 'HIGH',
		title: 'SQL Injection Vulnerability',
		path: '/api/users.ts',
		color: 'text-[#FFBF00]',
		bg: 'bg-[#FFBF00]/10',
		border: 'border-[#FFBF00]/30',
	},
	{
		id: 3,
		severity: 'MEDIUM',
		title: 'Outdated Dependency (lodash)',
		path: '/package.json',
		color: 'text-gray-400',
		bg: 'bg-gray-800/50',
		border: 'border-gray-700',
	},
]

export default function AICodeGuardDashboard() {
	const [repoUrl, setRepoUrl] = useState('')
	const [isAuditing, setIsAuditing] = useState(false)
	const [currentStep, setCurrentStep] = useState(0)
	// Используем any для упрощения, так как структура логов может меняться
	const [logs, setLogs] = useState<any[]>([])
	const [showFindings, setShowFindings] = useState(false)

	// Храним ID песочницы, полученный от бекенда
	const [workspaceId, setWorkspaceId] = useState<string | null>(null)

	const terminalEndRef = useRef<HTMLDivElement>(null)

	// Симуляция аудита (запускается ТОЛЬКО после получения workspaceId от сервера)
	useEffect(() => {
		if (!isAuditing || !workspaceId) return

		let logIndex = 0
		const interval = setInterval(() => {
			if (logIndex < MOCK_LOGS.length) {
				setLogs((prev) => [...prev, MOCK_LOGS[logIndex]])

				// Синхронизация шагов с логами (индексы немного смещены из-за реальных логов старта)
				if (logIndex === 1) setCurrentStep(1) // Cloning Repo
				if (logIndex === 3) setCurrentStep(2) // Dependencies
				if (logIndex === 6) setCurrentStep(3) // SAST
				if (logIndex === 10) setCurrentStep(4) // DAST
				if (logIndex === 11) {
					setCurrentStep(5) // Final Report
					setShowFindings(true)
				}

				logIndex++
			} else {
				clearInterval(interval)
			}
		}, 1200) // 1.2s между логами

		return () => clearInterval(interval)
	}, [isAuditing, workspaceId])

	// Автоскролл терминала вниз при появлении новых логов
	useEffect(() => {
		terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' })
	}, [logs])

	// Главная функция: отправка запроса на создание песочницы
	const handleStartAudit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!repoUrl) return

		// Подготовка UI к загрузке
		setIsAuditing(true)
		setCurrentStep(0)
		setShowFindings(false)
		setWorkspaceId(null)

		// Добавляем начальные логи в терминал
		setLogs([
			{
				type: 'info',
				text: `[INFO] Requesting secure Daytona environment for ${repoUrl}...`,
			},
			{
				type: 'info',
				text: `[INFO] Connecting to backend at localhost:5000...`,
			},
		])

		try {
			// Отправляем реальный запрос на ваш NestJS сервер
			const response = await fetch('http://localhost:5000/audit', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ repoUrl: repoUrl }),
			})

			if (!response.ok) {
				throw new Error(`Server error: ${response.status}`)
			}

			const data = await response.json()

			// Успешный ответ от сервера
			setLogs((prev) => [
				...prev,
				{
					type: 'success',
					text: `[SUCCESS] Sandbox allocated! Workspace ID: ${data.workspaceId}`,
				},
				{ type: 'info', text: '[INFO] Initializing AI Agent protocols...' },
			])

			// Сохраняем ID. Это действие автоматически запустит useEffect с симуляцией
			setWorkspaceId(data.workspaceId)
		} catch (error: any) {
			// Ошибка подключения (например, бекенд не запущен)
			setLogs((prev) => [
				...prev,
				{
					type: 'error',
					text: `[CRITICAL] Backend connection failed: ${error.message}`,
				},
				{
					type: 'error',
					text: `[CRITICAL] Is the NestJS server running on port 5000 with CORS enabled?`,
				},
			])
			setIsAuditing(false) // Разрешаем повторную попытку
		}
	}

	return (
		<div className='min-h-screen bg-[#111111] text-gray-200 font-sans selection:bg-[#00FF41] selection:text-black'>
			{/* --- Header --- */}
			<header className='flex items-center justify-between px-6 py-4 border-b border-[#1A1A1A] bg-[#111111] sticky top-0 z-10'>
				<div className='flex items-center gap-3'>
					<svg
						className='w-6 h-6 text-[#00FF41]'
						viewBox='0 0 24 24'
						fill='none'
						stroke='currentColor'
						strokeWidth='2'
						strokeLinecap='round'
						strokeLinejoin='round'
					>
						<path d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' />
					</svg>
					<h1 className='text-xl font-bold tracking-tight text-white'>
						AI Code Guard
					</h1>
				</div>
				<div className='flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00FF41]/10 border border-[#00FF41]/20 shadow-[0_0_10px_rgba(0,255,65,0.1)]'>
					<span
						className={`w-2 h-2 rounded-full ${workspaceId ? 'bg-[#00FF41]' : 'bg-[#FFBF00] animate-pulse'}`}
					></span>
					<span
						className={`text-xs font-medium uppercase tracking-wider ${workspaceId ? 'text-[#00FF41]' : 'text-[#FFBF00]'}`}
					>
						{workspaceId ? 'Sandbox Active' : 'System Ready'}
					</span>
				</div>
			</header>

			<main className='max-w-7xl mx-auto p-6 space-y-8'>
				{/* --- Top Section (Input Area) --- */}
				<section
					className={`transition-all duration-700 ease-in-out ${isAuditing ? 'opacity-50 blur-[1px] pointer-events-none' : 'opacity-100'}`}
				>
					<div className='max-w-3xl mx-auto mt-12 mb-8 text-center space-y-4'>
						<h2 className='text-3xl font-bold text-white'>
							Autonomous Security Auditor
						</h2>
						<p className='text-gray-400'>
							Deploy an AI agent into a secure Daytona sandbox to uncover
							zero-days, hardcoded secrets, and logical flaws in your
							repository.
						</p>
					</div>

					<form
						onSubmit={handleStartAudit}
						className='max-w-3xl mx-auto flex flex-col sm:flex-row gap-4'
					>
						<div className='relative flex-1'>
							<div className='absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-500'>
								<svg
									className='w-5 h-5'
									viewBox='0 0 24 24'
									fill='none'
									stroke='currentColor'
									strokeWidth='2'
								>
									<path d='M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' />
									<path d='M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' />
								</svg>
							</div>
							<input
								type='url'
								placeholder='https://github.com/user/repo'
								value={repoUrl}
								onChange={(e) => setRepoUrl(e.target.value)}
								required
								disabled={isAuditing}
								className='w-full bg-[#1A1A1A] border border-gray-800 text-white rounded-lg pl-12 pr-4 py-4 focus:outline-none focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] transition-all placeholder:text-gray-600 font-mono text-sm'
							/>
						</div>
						<button
							type='submit'
							disabled={isAuditing}
							className='bg-[#00FF41] text-black font-bold uppercase tracking-wide px-8 py-4 rounded-lg hover:bg-[#00cc33] hover:shadow-[0_0_20px_rgba(0,255,65,0.4)] transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap'
						>
							{isAuditing ? 'Connecting...' : 'Start Security Audit'}
							{!isAuditing && (
								<svg
									className='w-4 h-4'
									viewBox='0 0 24 24'
									fill='none'
									stroke='currentColor'
									strokeWidth='3'
								>
									<path d='M5 12h14M12 5l7 7-7 7' />
								</svg>
							)}
						</button>
					</form>
				</section>

				{/* --- Main Section (Active Audit View) --- */}
				{isAuditing && (
					<section className='grid grid-cols-1 lg:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700'>
						{/* Column 1: Agent Status */}
						<article className='col-span-1 bg-[#1A1A1A] border border-gray-800 rounded-xl p-5 flex flex-col h-[600px]'>
							<h3 className='text-sm font-semibold text-gray-400 uppercase tracking-wider mb-6 flex items-center gap-2'>
								<svg
									className='w-4 h-4'
									viewBox='0 0 24 24'
									fill='none'
									stroke='currentColor'
									strokeWidth='2'
								>
									<circle cx='12' cy='12' r='3' />
									<path d='M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' />
								</svg>
								Agent Process
							</h3>
							<div className='flex-1 space-y-1'>
								{AUDIT_STEPS.map((step, index) => {
									const isActive = index === currentStep
									const isCompleted = index < currentStep

									return (
										<div key={step} className='relative pl-6 py-3'>
											{index !== AUDIT_STEPS.length - 1 && (
												<div
													className={`absolute left-[11px] top-8 bottom-[-8px] w-[2px] ${isCompleted ? 'bg-[#00FF41]' : 'bg-gray-800'}`}
												></div>
											)}
											<div
												className={`absolute left-0 top-[14px] w-6 h-6 rounded-full border-2 flex items-center justify-center bg-[#1A1A1A] z-10 ${isCompleted ? 'border-[#00FF41] text-[#00FF41]' : isActive ? 'border-[#FFBF00] text-[#FFBF00] animate-pulse' : 'border-gray-800 text-gray-800'}`}
											>
												{isCompleted ? (
													<svg
														className='w-3 h-3'
														viewBox='0 0 24 24'
														fill='none'
														stroke='currentColor'
														strokeWidth='3'
													>
														<path d='M20 6L9 17l-5-5' />
													</svg>
												) : isActive ? (
													<div className='w-1.5 h-1.5 bg-[#FFBF00] rounded-full'></div>
												) : null}
											</div>
											<span
												className={`text-sm font-medium ${isCompleted ? 'text-gray-300' : isActive ? 'text-white' : 'text-gray-600'}`}
											>
												{step}
											</span>
											{isActive && (
												<div className='text-xs text-[#FFBF00] mt-1 font-mono'>
													Running...
												</div>
											)}
										</div>
									)
								})}
							</div>
						</article>

						{/* Column 2: Live Terminal */}
						<article className='col-span-1 lg:col-span-2 bg-[#0a0a0a] border border-gray-800 rounded-xl p-0 flex flex-col h-[600px] overflow-hidden shadow-2xl relative'>
							<div className='bg-[#1A1A1A] border-b border-gray-800 px-4 py-2 flex items-center justify-between'>
								<span className='text-xs font-mono text-gray-400'>
									root@daytona-sandbox:~
								</span>
								<div className='flex gap-1.5'>
									<div className='w-2.5 h-2.5 rounded-full bg-gray-700'></div>
									<div className='w-2.5 h-2.5 rounded-full bg-gray-700'></div>
									<div className='w-2.5 h-2.5 rounded-full bg-gray-700'></div>
								</div>
							</div>
							<div className='flex-1 overflow-y-auto p-4 font-mono text-sm space-y-1.5 custom-scrollbar'>
								{logs.map((log, i) => (
									<div key={i} className='leading-relaxed'>
										{log.type === 'cmd' && (
											<span className='text-[#00FF41]'>{log.text}</span>
										)}
										{log.type === 'info' && (
											<span className='text-gray-400'>{log.text}</span>
										)}
										{log.type === 'thought' && (
											<span className='text-[#FFBF00] opacity-90'>
												{log.text}
											</span>
										)}
										{log.type === 'warn' && (
											<span className='text-[#FFBF00] font-bold'>
												{log.text}
											</span>
										)}
										{log.type === 'error' && (
											<span className='text-[#FF3131] font-bold bg-[#FF3131]/10 px-1'>
												{log.text}
											</span>
										)}
										{log.type === 'success' && (
											<span className='text-[#00FF41] font-bold'>
												{log.text}
											</span>
										)}
									</div>
								))}
								{currentStep < 5 && (
									<div className='mt-1'>
										<span className='text-[#00FF41]'>$</span>
										<span className='inline-block w-2 h-4 bg-gray-400 ml-2 animate-pulse align-middle'></span>
									</div>
								)}
								<div ref={terminalEndRef} />
							</div>
						</article>

						{/* Column 3: Findings */}
						<article className='col-span-1 bg-[#1A1A1A] border border-gray-800 rounded-xl p-5 flex flex-col h-[600px]'>
							<h3 className='text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2'>
								<svg
									className='w-4 h-4'
									viewBox='0 0 24 24'
									fill='none'
									stroke='currentColor'
									strokeWidth='2'
								>
									<path d='M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' />
									<line x1='12' y1='9' x2='12' y2='13' />
									<line x1='12' y1='17' x2='12.01' y2='17' />
								</svg>
								Vulnerabilities
							</h3>
							<div className='grid grid-cols-3 gap-2 mb-6'>
								<div className='bg-[#FF3131]/10 border border-[#FF3131]/20 rounded-lg p-2 text-center'>
									<div className='text-2xl font-bold text-[#FF3131]'>
										{showFindings ? '1' : '0'}
									</div>
									<div className='text-[10px] uppercase text-gray-400'>
										Critical
									</div>
								</div>
								<div className='bg-[#FFBF00]/10 border border-[#FFBF00]/20 rounded-lg p-2 text-center'>
									<div className='text-2xl font-bold text-[#FFBF00]'>
										{showFindings ? '1' : '0'}
									</div>
									<div className='text-[10px] uppercase text-gray-400'>
										High
									</div>
								</div>
								<div className='bg-gray-800/50 border border-gray-700 rounded-lg p-2 text-center'>
									<div className='text-2xl font-bold text-gray-300'>
										{showFindings ? '1' : '0'}
									</div>
									<div className='text-[10px] uppercase text-gray-400'>
										Medium
									</div>
								</div>
							</div>
							<div className='flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar'>
								{showFindings ? (
									MOCK_FINDINGS.map((finding) => (
										<div
											key={finding.id}
											className='bg-[#111111] border border-gray-800 rounded-lg p-3 hover:border-gray-600 transition-colors group'
										>
											<div className='flex justify-between items-start mb-2'>
												<span
													className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${finding.color} ${finding.bg} border ${finding.border}`}
												>
													{finding.severity}
												</span>
											</div>
											<h4 className='text-sm font-medium text-white mb-1'>
												{finding.title}
											</h4>
											<div className='flex items-center gap-1 text-xs text-gray-500 font-mono mb-3 bg-[#1A1A1A] p-1 rounded'>
												<svg
													className='w-3 h-3'
													viewBox='0 0 24 24'
													fill='none'
													stroke='currentColor'
													strokeWidth='2'
												>
													<path d='M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z' />
													<polyline points='13 2 13 9 20 9' />
												</svg>
												{finding.path}
											</div>
											<button className='w-full py-1.5 text-xs font-medium text-gray-300 bg-[#1A1A1A] border border-gray-700 rounded hover:border-[#00FF41] hover:text-[#00FF41] transition-colors flex items-center justify-center gap-1.5'>
												AI Fix
											</button>
										</div>
									))
								) : (
									<div className='h-full flex flex-col items-center justify-center text-gray-600 text-sm text-center px-4'>
										<svg
											className='w-8 h-8 mb-2 opacity-50'
											viewBox='0 0 24 24'
											fill='none'
											stroke='currentColor'
											strokeWidth='1.5'
										>
											<circle cx='11' cy='11' r='8' />
											<line x1='21' y1='21' x2='16.65' y2='16.65' />
										</svg>
										Awaiting scan results...
									</div>
								)}
							</div>
						</article>
					</section>
				)}
			</main>

			<style
				dangerouslySetInnerHTML={{
					__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #333; border-radius: 20px; }
      `,
				}}
			/>
		</div>
	)
}
