import { chatApi } from '../services/chat.api';
import { mergeChatMessages } from '../utils/chat';
import { useEffect, useState } from 'react';
import { matchApi } from '../services/match.api';
import { createMatchSocket } from '../services/websocket';

import {
    mergeBalls,
    applyCommentary,
    updateMatchFromBall,
    MAX_RECENT_BALLS,
} from '../utils/liveMatch';

export function useLiveMatch(initialMatch) {
    const [match, setMatch] = useState(initialMatch);
    const [balls, setBalls] = useState([]);
    const [connectionStatus, setConnectionStatus] =
        useState('connecting');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const matchId = initialMatch.id;
    const initialSeq = initialMatch.lastSeq;
    const [leaderboard, setLeaderboard] = useState([]);
    const [chatMessages, setChatMessages] = useState([]);

    useEffect(() => {
        let active = true;
        let socket = null;
        let reconnectTimer = null;
        let reconnectAttempts = 0;
        let lastSeq = initialSeq;
        let leaderboardVersion = 0;

        const pendingCommentary = new Map();
        const controller = new AbortController();


        function processBall(ball) {
            if (ball.seq <= lastSeq) return;

            if (ball.seq !== lastSeq + 1) {
                console.warn('Missing sequence:', {
                    expected: lastSeq + 1,
                    received: ball.seq,
                });

                socket?.close(4000, 'Sequence gap');
                return;
            }

            lastSeq = ball.seq;

            const commentary = pendingCommentary.get(ball.seq);

            if (commentary) {
                ball = {
                    ...ball,
                    commentary: commentary.commentary,
                    commentary_source: commentary.commentarySource,
                    commentary_updated_at: commentary.updatedAt,
                };

                pendingCommentary.delete(ball.seq);
            }

            setBalls((previous) => mergeBalls(previous, [ball]));

            setMatch((previous) =>
                updateMatchFromBall(previous, ball)
            );
        }

        function processCommentary(event) {
            if (event.seq > lastSeq) {
                pendingCommentary.set(event.seq, event);

                if (pendingCommentary.size > 100) {
                    const oldest = pendingCommentary.keys().next().value;
                    pendingCommentary.delete(oldest);
                }
            }

            setBalls((previous) =>
                applyCommentary(previous, event)
            );
        }

        async function refreshCommentary() {
            try {
                const since = Math.max(
                    0,
                    lastSeq - MAX_RECENT_BALLS
                );

                const data = await matchApi.getBalls(
                    matchId,
                    since,
                    controller.signal
                );

                if (!active) return;

                // Refresh existing deliveries without advancing
                // the WebSocket replay cursor.
                setBalls((previous) => {
                    const existingSeqs = new Set(
                        previous.map((ball) => ball.seq)
                    );

                    const updates = data.balls.filter(
                        (ball) => existingSeqs.has(ball.seq)
                    );

                    return mergeBalls(previous, updates);
                });
            } catch (err) {
                if (active && err.name !== 'AbortError') {
                    console.warn('Commentary refresh failed:', err.message);
                }
            }
        }

        function scheduleReconnect() {
            if (!active || reconnectTimer) return;

            setConnectionStatus('reconnecting');

            const delay = Math.min(
                1000 * 2 ** reconnectAttempts,
                10000
            );

            reconnectAttempts += 1;

            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connect();
            }, delay);
        }

        async function refreshLeaderboard() {
            const requestVersion = ++leaderboardVersion;

            try {
                const data = await matchApi.getLeaderboard(matchId);

                if (
                    active &&
                    requestVersion === leaderboardVersion
                ) {
                    setLeaderboard(data.leaderboard);
                }

            } catch (err) {
                if (active) {
                    console.warn(
                        'Leaderboard refresh failed:',
                        err.message
                    );
                }
            }
        }

        async function refreshChatHistory() {
            try {
                const data = await chatApi.getMessages(
                    matchId,
                    controller.signal
                );

                if (!active) return;

                setChatMessages(previous =>
                    mergeChatMessages(
                        previous,
                        data.messages
                    )
                );

            } catch (err) {
                if (active && err.name !== 'AbortError') {
                    console.warn(
                        'Chat history refresh failed:',
                        err.message
                    );
                }
            }
        }

        function connect() {
            if (!active) return;

            socket = createMatchSocket(matchId, lastSeq);

            socket.onmessage = (message) => {
                if (!active) return;

                try {
                    const event = JSON.parse(message.data);

                    switch (event.type) {
                        case 'connected':
                            reconnectAttempts = 0;
                            setConnectionStatus('connected');
                            setError('');

                            refreshCommentary();
                            refreshLeaderboard();
                            refreshChatHistory();

                            break;

                        case 'ball':
                            processBall(event);
                            break;

                        case 'commentary':
                            processCommentary(event);
                            break;

                        case 'leaderboard':
                            leaderboardVersion += 1;
                            setLeaderboard(event.leaderboard);
                            break;

                        case 'chat':
                            setChatMessages(previous =>
                                mergeChatMessages(
                                    previous,
                                    [event.message]
                                )
                            );
                            break;

                        default:
                            break;
                    }
                } catch (err) {
                    console.error('Invalid WebSocket event:', err);
                }
            };

            socket.onerror = () => {
                if (!active) return;

                setConnectionStatus('reconnecting');
            };

            socket.onclose = () => {
                if (!active) return;

                scheduleReconnect();
            };
        }

        async function initialize() {
            try {
                const since = Math.max(
                    0,
                    initialSeq - MAX_RECENT_BALLS
                );

                const data = await matchApi.getBalls(
                    matchId,
                    since,
                    controller.signal
                );

                if (!active) return;

                const history = [...data.balls].sort(
                    (a, b) => a.seq - b.seq
                );

                // Only advance the cursor across contiguous deliveries.
                for (const ball of history) {
                    if (ball.seq <= lastSeq) continue;
                    if (ball.seq !== lastSeq + 1) break;

                    lastSeq = ball.seq;

                    setMatch((previous) =>
                        updateMatchFromBall(previous, ball)
                    );
                }

                setBalls(
                    mergeBalls(
                        [],
                        history.filter((ball) => ball.seq <= lastSeq)
                    )
                );
            } catch (err) {
                if (!active || err.name === 'AbortError') return;

                setError(err.message);
            } finally {
                if (active) {
                    setLoading(false);
                    connect();
                }
            }
        }

        initialize();

        return () => {
            active = false;

            controller.abort();
            clearTimeout(reconnectTimer);

            if (socket) {
                socket.onmessage = null;
                socket.onerror = null;
                socket.onclose = null;
                socket.close();
            }

            pendingCommentary.clear();
        };
    }, [matchId, initialSeq]);

    return {
        match,
        balls,
        connectionStatus,
        loading,
        error,
        leaderboard,
        chatMessages,
    };
}