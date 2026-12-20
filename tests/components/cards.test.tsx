import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BudgetProgressCard } from '@/components/BudgetProgressCard';
import { AlertCard } from '@/components/AlertCard';

describe('UI components (TC-DASH-04, TC-BUD-02, TC-ALERT-04)', () => {
  it('renders BudgetProgressCard with warning state and delete action', async () => {
    const onDelete = jest.fn();
    render(
      <BudgetProgressCard
        id="b1"
        categoryName="Groceries"
        categoryColor="#10b981"
        spentAmount={420}
        limitAmount={500}
        remainingAmount={80}
        percentage={84}
        barPercentage={84}
        status="warning"
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText('Groceries')).toBeInTheDocument();
    expect(screen.getByText('Near limit (80%+)')).toBeInTheDocument();
    expect(screen.getByText('$420.00 spent')).toBeInTheDocument();
    expect(screen.getByText('$80.00 left')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /delete groceries budget/i }));
    expect(onDelete).toHaveBeenCalledWith('b1');
  });

  it('renders AlertCard and triggers mark read & dismiss callbacks', async () => {
    const onMarkRead = jest.fn();
    const onDismiss = jest.fn();

    render(
      <AlertCard
        id="a1"
        categoryName="Dining"
        threshold={100}
        message="Budget exceeded for Dining."
        isRead={false}
        month="2026-12"
        onMarkRead={onMarkRead}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText('100% threshold')).toBeInTheDocument();
    expect(screen.getByText('Budget exceeded for Dining.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /mark read/i }));
    expect(onMarkRead).toHaveBeenCalledWith('a1');

    await userEvent.click(screen.getByRole('button', { name: /dismiss alert/i }));
    expect(onDismiss).toHaveBeenCalledWith('a1');
  });
});
