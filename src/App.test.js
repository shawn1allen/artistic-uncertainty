import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('starts a configured experiment', () => {
  jest.useFakeTimers();
  render(<App />);

  expect(screen.getByRole('heading', { name: /watch randomness become data/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /run experiment/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /run experiment/i }));

  expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  expect(screen.getByText(/experiment running/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /reset/i }));
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});
