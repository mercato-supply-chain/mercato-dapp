type DashboardPageHeaderProps = {
  title: string
  description?: string
}

export function DashboardPageHeader({ title, description }: DashboardPageHeaderProps) {
  return (
    <header className="mb-8">
      <h1 className="market-heading">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-base text-muted-foreground">{description}</p>}
    </header>
  )
}
