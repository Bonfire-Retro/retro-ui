import {fireEvent, render, screen} from '@testing-library/react';
import {RetroComponent} from './Retro.tsx';
import '@testing-library/jest-dom';
import {RetroColumn} from "./components/retro-column/RetroColumn.tsx";
import { DateTime } from "luxon";
import {PropsWithChildren} from "react";
import {useActionItems, useRetro} from "../../context/hooks.tsx";
import {Mock} from "vitest";
import {useNavigate} from "react-router-dom";
import {clearShareToken} from "../../services/anonymous-auth/AnonymousAuthService.ts";
import {MobileTabBar} from "./components/mobile-tab-bar/MobileTabBar.tsx";
import {useIsMobile} from "../../hooks/useIsMobile";
import {SortValue} from "./components/sort-toggle/SortValue.ts";

vi.mock('react-router-dom', () => ({
  useLoaderData: vi.fn(),
  useNavigate: vi.fn(),
  Link: ({ to, children, ...props }: PropsWithChildren<{to: string}>) => (
      <a href={to} {...props}>
        {children}
      </a>
  ),
}));

vi.mock('./RetroPage.module.css', () => ({
  default: {
    retroColumns: 'mock-retro-columns-class',
    retroColumnsContainer: 'mock-retro-columns-container-class',
    retroHeaderContainer: 'mock-retro-header-container-class',
    mobileColumnsContainer: 'mock-mobile-columns-container-class',
    mobileHidden: 'mock-mobile-hidden-class',
    mobileActionItems: 'mock-mobile-action-items-class',
  },
}));

vi.mock('../../hooks/useIsMobile', () => ({
    useIsMobile: vi.fn().mockReturnValue(false),
}));

vi.mock('./components/mobile-tab-bar/MobileTabBar.tsx', () => ({
    MobileTabBar: vi.fn(() => null),
    ACTION_ITEMS_TAB: 'ACTION_ITEMS',
}));

vi.mock('../../context/hooks.tsx', () => ({
  useRetro: vi.fn(),
  useActionItems: vi.fn(),
  useCategoryStyling: vi.fn(() => ({backgroundColor: '#ffffff', textColor: '#000000'})),
}));

vi.mock('./components/retro-column/RetroColumn.tsx', () => ({
    RetroColumn: vi.fn(() => null),
}));

vi.mock('../../services/anonymous-auth/AnonymousAuthService.ts', () => ({
    clearShareToken: vi.fn(),
}));

vi.mock('./components/share-button/ShareButton.tsx', () => ({
    ShareButton: () => <button>Share</button>,
}));

vi.mock('./components/focus-thought-modal/FocusThoughtModal.tsx', () => ({
    FocusThoughtModal: () => null,
}));

describe('RetroComponent', () => {
  const mockRetro = {
    id: 'retro-123',
    teamId: 'team-456',
    finished: false,
    createdAt: DateTime.now(),
    thoughts: [
      {
        id: 'thought-1',
        message: 'Test thought 1',
        votes: 0,
        completed: false,
        category: 'Went Well',
        retroId: 'retro-123',
        createdAt: DateTime.now(),
      },
      {
        id: 'thought-2',
        message: 'Test thought 2',
        votes: 0,
        completed: false,
        category: 'Needs Improvement',
        retroId: 'retro-123',
        createdAt: DateTime.now(),
      },
    ],
    template: {
      id: 'template-1',
      name: 'Basic Retro',
      description: 'A basic retrospective template',
      categories: [
        {
          name: 'Went Well',
          description: 'Went Well description',
          position: 0,
          lightBackgroundColor: '#e6ffed',
          lightTextColor: '#000',
          darkBackgroundColor: '#0e4429',
          darkTextColor: '#fff',
        },
        {
          name: 'Needs Improvement',
          description: 'Needs Improvement description',
          position: 1,
          lightBackgroundColor: '#ffeef0',
          lightTextColor: '#000',
          darkBackgroundColor: '#86181d',
          darkTextColor: '#fff',
        },
      ],
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useRetro as Mock).mockReturnValue({ retro: mockRetro });
    (useActionItems as Mock).mockReturnValue({ actionItems: [] });
  });

  it('renders retro component with correct categories', () => {
    render(<RetroComponent anonymous={false} />);

    expect(screen.getByText(/Basic Retro/, {selector: 'span'})).toBeInTheDocument();
    expect(RetroColumn).toHaveBeenCalledWith(expect.objectContaining({ category: mockRetro.template.categories[0] }), undefined);
    expect(RetroColumn).toHaveBeenCalledWith(expect.objectContaining({ category: mockRetro.template.categories[1] }), undefined);
  });

  it('sorts thoughts by createdAt before passing to RetroColumn', () => {
    const thought1 = {
      id: 'thought-1',
      message: 'Test thought 1',
      votes: 0,
      completed: false,
      category: 'Went Well',
      retroId: 'retro-123',
      createdAt: DateTime.fromISO('2025-01-02'),
    };
    const thought2 = {
      id: 'thought-2',
      message: 'Test thought 2',
      votes: 0,
      completed: false,
      category: 'Went Well',
      retroId: 'retro-123',
      createdAt: DateTime.fromISO('2025-01-01'),
    };
    (useRetro as Mock).mockReturnValue({
      retro: {
        ...mockRetro,
        thoughts: [thought1, thought2],
      },
    });

    render(<RetroComponent anonymous={false} />);

    expect(RetroColumn).toHaveBeenCalledWith(
        expect.objectContaining({
          thoughts: [thought2, thought1],
        }),
        undefined
    );
  });

    it('passes the retro-wide sort value to each RetroColumn', () => {
        render(<RetroComponent anonymous={false} />);

        expect(RetroColumn).toHaveBeenCalledWith(
            expect.objectContaining({ sortValue: SortValue.TIME }),
            undefined
        );
    });

    it('passes the updated sort value to each RetroColumn when the sort toggle is switched', () => {
        render(<RetroComponent anonymous={false} />);

        fireEvent.click(screen.getByRole('switch'));

        expect(RetroColumn).toHaveBeenLastCalledWith(
            expect.objectContaining({ sortValue: SortValue.VOTES }),
            undefined
        );
    });

    it('should display the end retro button', () => {
        render(<RetroComponent anonymous={false} />);
        expect(screen.getByText('End Retro')).toBeInTheDocument();
    });

    it('should redirect back to the team page when finished is true', () => {
        const mockNavigate = vi.fn();
        (useNavigate as Mock).mockReturnValue(mockNavigate);
        (useRetro as Mock).mockReturnValue({ retro: {...mockRetro, finished: true } });
        render(<RetroComponent anonymous={false} />);
        expect(mockNavigate).toHaveBeenCalledWith(`/teams/${mockRetro.teamId}`);
    });

    it('should clear any share token when finished for a team member', () => {
        (useNavigate as Mock).mockReturnValue(vi.fn());
        (useRetro as Mock).mockReturnValue({ retro: {...mockRetro, finished: true } });
        render(<RetroComponent anonymous={false} />);
        expect(clearShareToken).toHaveBeenCalledWith('retro-123');
    });

    it('should not redirect if finished is false', () => {
        const mockNavigate = vi.fn();
        (useNavigate as Mock).mockReturnValue(mockNavigate);
        (useRetro as Mock).mockReturnValue({ retro: {...mockRetro, finished: false } });
        render(<RetroComponent anonymous={false} />);
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    describe('anonymous mode', () => {
        it('should hide the back link in anonymous mode', () => {
            render(<RetroComponent anonymous={true} />);
            expect(screen.queryByText('<')).not.toBeInTheDocument();
        });

        it('should hide the End Retro button in anonymous mode', () => {
            render(<RetroComponent anonymous={true} />);
            expect(screen.queryByText('End Retro')).not.toBeInTheDocument();
        });

        it('should hide the Share button in anonymous mode', () => {
            render(<RetroComponent anonymous={true} />);
            expect(screen.queryByText('Share')).not.toBeInTheDocument();
        });

        it('should hide the ActionItemsTab in anonymous mode', () => {
            render(<RetroComponent anonymous={true} />);
            expect(screen.queryByText('Action Items')).not.toBeInTheDocument();
        });

        it('should redirect to / and clear share token when retro is finished in anonymous mode', () => {
            const mockNavigate = vi.fn();
            (useNavigate as Mock).mockReturnValue(mockNavigate);
            (useRetro as Mock).mockReturnValue({ retro: {...mockRetro, finished: true } });
            render(<RetroComponent anonymous={true} />);
            expect(clearShareToken).toHaveBeenCalledWith('retro-123');
            expect(mockNavigate).toHaveBeenCalledWith('/');
        });
    });

    describe('authenticated mode', () => {
        it('should show the back link', () => {
            render(<RetroComponent anonymous={false} />);
            expect(screen.getByText('<')).toBeInTheDocument();
        });

        it('should show the Share button', () => {
            render(<RetroComponent anonymous={false} />);
            expect(screen.getByText('Share')).toBeInTheDocument();
        });
    });

    describe('mobile mode', () => {
        beforeEach(() => {
            (useIsMobile as Mock).mockReturnValue(true);
        });

        it('should render MobileTabBar on mobile', () => {
            render(<RetroComponent anonymous={false} />);
            expect(MobileTabBar).toHaveBeenCalledWith(
                expect.objectContaining({
                    categories: mockRetro.template.categories,
                    activeTab: 'Went Well',
                    showActionItems: true,
                }),
                undefined
            );
        });

        it('should not render MobileTabBar on desktop', () => {
            (useIsMobile as Mock).mockReturnValue(false);
            render(<RetroComponent anonymous={false} />);
            expect(MobileTabBar).not.toHaveBeenCalled();
        });

        it('should hide Action Items tab for anonymous users on mobile', () => {
            render(<RetroComponent anonymous={true} />);
            expect(MobileTabBar).toHaveBeenCalledWith(
                expect.objectContaining({
                    showActionItems: false,
                }),
                undefined
            );
        });

        it('should default active tab to first category', () => {
            render(<RetroComponent anonymous={false} />);
            expect(MobileTabBar).toHaveBeenCalledWith(
                expect.objectContaining({
                    activeTab: 'Went Well',
                }),
                undefined
            );
        });

        it('should always render all RetroColumns on mobile (all stay mounted)', () => {
            render(<RetroComponent anonymous={false} />);
            expect(RetroColumn).toHaveBeenCalledTimes(2);
        });
    });
});
