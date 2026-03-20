const budgetRows = [
  { item: 'Tiles and finishing', variance: 22.4, status: 'Over reference' },
  { item: 'Electrical variation', variance: 14.1, status: 'Within review' },
  { item: 'Custom joinery', variance: 19.3, status: 'Awaiting approval' },
]

export function BudgetTableMobile() {
  return (
    <section className="portal-card budget-mobile-table" data-testid="budget-mobile-table">
      <h3>Budget Reference Table</h3>
      <div className="mobile-scroll-region" data-testid="budget-scroll-region">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Variance %</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {budgetRows.map((row) => (
              <tr key={row.item}>
                <td>{row.item}</td>
                <td className={row.variance > 20 ? 'metric-critical' : ''}>{row.variance.toFixed(1)}%</td>
                <td>{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}