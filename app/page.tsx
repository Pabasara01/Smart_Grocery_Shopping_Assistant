'use client';

import { useState, useEffect, useRef } from 'react';
import { GroceryItem, AssistantResponse } from '@/types';
import styles from './page.module.css';

export default function Home() {
  const [command, setCommand] = useState('');
  const [messages, setMessages] = useState<AssistantResponse[]>([]);
  const [groceryList, setGroceryList] = useState<GroceryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('List');
  const [showAssistant, setShowAssistant] = useState(true);
  const [viewFilter, setViewFilter] = useState<'All' | 'Pending' | 'Purchased'>('All');
  const [activeSidebarIcon, setActiveSidebarIcon] = useState<'profile' | 'menu' | 'calendar' | null>('menu');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const assistantMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadGroceryList();
    loadAutoSuggestions();
  }, []);

  useEffect(() => {
    scrollToBottom();
    // Also scroll assistant messages
    if (assistantMessagesRef.current) {
      assistantMessagesRef.current.scrollTop = assistantMessagesRef.current.scrollHeight;
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadGroceryList = async () => {
    try {
      const response = await fetch('/api/grocery-list');
      const data = await response.json();
      setGroceryList(data.list || []);
    } catch (error) {
      console.error('Error loading grocery list:', error);
    }
  };

  const loadAutoSuggestions = async () => {
    try {
      const response = await fetch('/api/assistant');
      const data = await response.json();
      if (data.suggestions && data.suggestions.length > 0) {
        setMessages(prev => [...prev, ...data.suggestions]);
      }
    } catch (error) {
      console.error('Error loading suggestions:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'command', command }),
      });

      const data = await response.json();
      if (data.responses) {
        setMessages(prev => [...prev, ...data.responses]);
      }
      setCommand('');
      await loadGroceryList();
    } catch (error) {
      console.error('Error processing command:', error);
      setMessages(prev => [...prev, {
        type: 'info',
        message: 'Sorry, there was an error processing your command.',
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddItem = async (itemName: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', item: { name: itemName } }),
      });

      const data = await response.json();
      if (data.alternative) {
        setMessages(prev => [...prev, data.alternative]);
      }
      // Add success message
      setMessages(prev => [...prev, {
        type: 'info',
        message: `✓ Added "${itemName}" to your grocery list.`,
      }]);
      await loadGroceryList();
    } catch (error) {
      console.error('Error adding item:', error);
      setMessages(prev => [...prev, {
        type: 'info',
        message: 'Sorry, there was an error adding the item.',
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveItem = async (id: string) => {
    try {
      const item = groceryList.find(i => i.id === id);
      await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove', item: { id } }),
      });
      await loadGroceryList();
      if (item) {
        setMessages(prev => [...prev, {
          type: 'info',
          message: `✓ Removed "${item.name}" from your grocery list.`,
        }]);
      }
    } catch (error) {
      console.error('Error removing item:', error);
      setMessages(prev => [...prev, {
        type: 'info',
        message: 'Sorry, there was an error removing the item.',
      }]);
    }
  };

  const handleMarkPurchased = async (id: string) => {
    try {
      const item = groceryList.find(i => i.id === id);
      await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'purchase', item: { id } }),
      });
      await loadGroceryList();
      if (item) {
        setMessages(prev => [...prev, {
          type: 'info',
          message: `✓ Marked "${item.name}" as purchased.`,
        }]);
      }
    } catch (error) {
      console.error('Error marking as purchased:', error);
      setMessages(prev => [...prev, {
        type: 'info',
        message: 'Sorry, there was an error marking the item.',
      }]);
    }
  };

  const getMessageClassName = (type: string) => {
    switch (type) {
      case 'suggestion':
        return styles.suggestion;
      case 'reminder':
        return styles.reminder;
      case 'alternative':
        return styles.alternative;
      default:
        return styles.info;
    }
  };

  const unpurchasedItems = groceryList.filter(item => !item.isPurchased);
  const purchasedItems = groceryList.filter(item => item.isPurchased);
  
  // Filter grocery list based on view filter
  const filteredGroceryList = viewFilter === 'All' 
    ? groceryList 
    : viewFilter === 'Pending' 
    ? unpurchasedItems 
    : purchasedItems;

  // Handlers for quick action cards
  const handleQuickAction = async (action: string) => {
    setIsLoading(true);
    try {
      let commandText = '';
      switch (action) {
        case 'add':
          commandText = 'suggest';
          break;
        case 'analysis':
          commandText = 'healthier';
          break;
        case 'reminders':
          commandText = 'reminders';
          break;
      case 'budget':
          // Budget calculation - show total items count
          setMessages(prev => [...prev, {
            type: 'info',
            message: `📊 Budget Summary:\nTotal Items: ${groceryList.length}\nItems to Buy: ${unpurchasedItems.length}\nPurchased: ${purchasedItems.length}`,
          }]);
          setIsLoading(false);
          return;
      }
      
      if (commandText) {
        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'command', command: commandText }),
        });

        const data = await response.json();
        if (data.responses) {
          setMessages(prev => [...prev, ...data.responses]);
        }
        await loadGroceryList();
      }
    } catch (error) {
      console.error('Error processing quick action:', error);
      setMessages(prev => [...prev, {
        type: 'info',
        message: 'Sorry, there was an error processing your request.',
      }]);
    } finally {
      setIsLoading(false);
    }
  };


  // Handler for sidebar buttons
  const handleSidebarAction = (action: string) => {
    switch (action) {
      case 'profile':
        setActiveSidebarIcon('profile');
        setMessages(prev => [...prev, {
          type: 'info',
          message: `👤 Profile Information:\n\nTotal Items in History: ${groceryList.length}\nItems to Buy: ${unpurchasedItems.length}\nPurchased Items: ${purchasedItems.length}\n\nYour shopping preferences are being tracked!`,
        }]);
        break;
      case 'menu':
        setActiveSidebarIcon('menu');
        setViewFilter('All');
        // Show grocery list summary
        if (groceryList.length > 0) {
          const listSummary = groceryList.slice(0, 5).map(item => `- ${item.name}${item.isPurchased ? ' ✓' : ''}`).join('\n');
          const moreItems = groceryList.length > 5 ? `\n... and ${groceryList.length - 5} more items` : '';
          setMessages(prev => [...prev, {
            type: 'info',
            message: `📋 Your Grocery List:\n\n${listSummary}${moreItems}`,
          }]);
        } else {
          setMessages(prev => [...prev, {
            type: 'info',
            message: '📋 Your grocery list is empty. Add items to get started!',
          }]);
        }
        break;
      case 'calendar':
        setActiveSidebarIcon('calendar');
        // Show expiration reminders
        handleQuickAction('reminders');
        break;
    }
  };

  return (
    <div className={styles.container}>
      {/* Top Navigation */}
      <div className={styles.topNav}>
        <div className={styles.navTabs}>
          <button 
            className={`${styles.navTab} ${activeTab === 'List' ? styles.active : ''}`}
            onClick={() => {
              setActiveTab('List');
              setViewFilter('All');
              setActiveSidebarIcon('menu');
            }}
          >
            List
          </button>
          <button 
            className={`${styles.navTab} ${activeTab === 'Shop' ? styles.active : ''}`}
            onClick={() => {
              setActiveTab('Shop');
              setViewFilter('Pending');
              setActiveSidebarIcon('menu');
              setMessages(prev => [...prev, {
                type: 'info',
                message: `🛒 Shopping Mode:\n\nYou have ${unpurchasedItems.length} item${unpurchasedItems.length !== 1 ? 's' : ''} to buy.\n\n${unpurchasedItems.length > 0 ? unpurchasedItems.slice(0, 5).map(item => `- ${item.name}`).join('\n') + (unpurchasedItems.length > 5 ? `\n... and ${unpurchasedItems.length - 5} more` : '') : 'Your shopping list is complete!'}`,
              }]);
            }}
          >
            Shop
          </button>
          <button 
            className={`${styles.navTab} ${activeTab === 'History' ? styles.active : ''}`}
            onClick={() => {
              setActiveTab('History');
              setViewFilter('Purchased');
              setActiveSidebarIcon('calendar');
              setMessages(prev => [...prev, {
                type: 'info',
                message: `📜 Purchase History:\n\nYou've purchased ${purchasedItems.length} item${purchasedItems.length !== 1 ? 's' : ''}.\n\n${purchasedItems.length > 0 ? purchasedItems.slice(0, 5).map(item => `- ${item.name} ✓`).join('\n') + (purchasedItems.length > 5 ? `\n... and ${purchasedItems.length - 5} more` : '') : 'No purchase history yet.'}`,
              }]);
            }}
          >
            History
          </button>
        </div>
      </div>

      <div className={styles.mainContent}>
        {/* Left Sidebar */}
        <div className={styles.leftSidebar}>
          <button 
            className={`${styles.sidebarIcon} ${activeSidebarIcon === 'profile' ? styles.sidebarIconActive : ''}`}
            title="Profile"
            onClick={() => handleSidebarAction('profile')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </button>
          <button 
            className={`${styles.sidebarIcon} ${activeSidebarIcon === 'menu' ? styles.sidebarIconActive : ''}`}
            title="Menu"
            onClick={() => handleSidebarAction('menu')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
          </button>
          <button 
            className={`${styles.sidebarIcon} ${activeSidebarIcon === 'calendar' ? styles.sidebarIconActive : ''}`}
            title="Calendar"
            onClick={() => handleSidebarAction('calendar')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </button>
        </div>

        {/* Main Area */}
        <div className={styles.mainArea}>
          <div className={styles.groceryDisplay}>
            <div className={styles.groceryInfo}>
              <button 
                className={styles.backButton}
                onClick={() => setMessages([])}
                title="Clear messages"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
              <h2 className={styles.groceryTitle}>Smart Grocery List</h2>
              <p className={styles.grocerySubtitle}>AI-powered shopping assistant</p>
              <div className={styles.viewOptions}>
                <button 
                  className={`${styles.viewOption} ${viewFilter === 'All' ? styles.active : ''}`}
                  onClick={() => setViewFilter('All')}
                >
                  All
                </button>
                <button 
                  className={`${styles.viewOption} ${viewFilter === 'Pending' ? styles.active : ''}`}
                  onClick={() => setViewFilter('Pending')}
                >
                  Pending
                </button>
                <button 
                  className={`${styles.viewOption} ${viewFilter === 'Purchased' ? styles.active : ''}`}
                  onClick={() => setViewFilter('Purchased')}
                >
                  Purchased
                </button>
              </div>
            </div>

            <div className={styles.groceryVisual}>
              <div className={styles.groceryStats}>
                <div className={styles.statCard}>
                  <div className={styles.statNumber}>{unpurchasedItems.length}</div>
                  <div className={styles.statLabel}>Items to Buy</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statNumber}>{purchasedItems.length}</div>
                  <div className={styles.statLabel}>Purchased</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statNumber}>{groceryList.length}</div>
                  <div className={styles.statLabel}>Total Items</div>
                </div>
              </div>
              
              {/* Grocery List Display */}
              <div className={styles.groceryListContainer}>
                {filteredGroceryList.length === 0 ? (
                  <p className={styles.emptyList}>
                    {viewFilter === 'All' 
                      ? 'Your grocery list is empty. Add items to get started!'
                      : viewFilter === 'Pending'
                      ? 'No pending items. Great job!'
                      : 'No purchased items yet.'}
                  </p>
                ) : (
                  <div className={styles.groceryItemsList}>
                    {filteredGroceryList.map(item => (
                      <div key={item.id} className={`${styles.groceryListItem} ${item.isPurchased ? styles.purchased : ''}`}>
                        <span className={styles.itemName}>{item.name}</span>
                        <div className={styles.itemActions}>
                          {!item.isPurchased && (
                            <button
                              onClick={() => handleMarkPurchased(item.id)}
                              className={styles.checkButton}
                              title="Mark as purchased"
                            >
                              ✓
                            </button>
                          )}
                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            className={styles.deleteButton}
                            title="Remove item"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AI Assistant Window */}
          {showAssistant && (
            <div className={styles.assistantWindow}>
              <div className={styles.assistantHeader}>
                <h3>AI Assistant</h3>
                <button className={styles.closeButton} onClick={() => setShowAssistant(false)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
              <p className={styles.assistantGreeting}>How can I help you?</p>
              <div className={styles.quickActions}>
                <button 
                  className={styles.quickActionCard}
                  onClick={() => handleQuickAction('add')}
                >
                  <div className={styles.quickActionIcon}>💡</div>
                  <div className={styles.quickActionText}>
                    <div>Get Suggestions</div>
                    <div className={styles.quickActionSubtext}>Smart recommendations</div>
                  </div>
                </button>
                <button 
                  className={styles.quickActionCard}
                  onClick={() => handleQuickAction('analysis')}
                >
                  <div className={styles.quickActionIcon}>📊</div>
                  <div className={styles.quickActionText}>
                    <div>Analysis</div>
                    <div className={styles.quickActionSubtext}>Healthier</div>
                  </div>
                </button>
                <button 
                  className={styles.quickActionCard}
                  onClick={() => handleQuickAction('reminders')}
                >
                  <div className={styles.quickActionIcon}>⏰</div>
                  <div className={styles.quickActionText}>
                    <div>Reminders</div>
                    <div className={styles.quickActionSubtext}>Expiring items</div>
                  </div>
                </button>
              </div>
              <div className={styles.assistantMessages} ref={assistantMessagesRef}>
                {messages.length === 0 ? (
                  <div className={styles.noMessages}>
                    <p>No messages yet. Try asking for suggestions or adding items!</p>
                  </div>
                ) : (
                  messages.slice(-5).map((msg, index) => (
                    <div key={index} className={`${styles.assistantMessage} ${getMessageClassName(msg.type)}`}>
                      <div className={styles.messageText}>
                        {msg.message.split('\n').map((line, i) => (
                          <div key={i}>{line}</div>
                        ))}
                      </div>
                      {msg.data?.suggestedItem && (
                        <button
                          onClick={() => handleAddItem(msg.data.suggestedItem)}
                          className={styles.addSuggestionBtn}
                          disabled={isLoading}
                        >
                          Add {msg.data.suggestedItem}
                        </button>
                      )}
                      {msg.type === 'alternative' && msg.data?.alternative && (
                        <button
                          onClick={() => handleAddItem(msg.data.alternative)}
                          className={styles.addAlternativeBtn}
                          disabled={isLoading}
                        >
                          Add {msg.data.alternative} instead
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSubmit} className={styles.assistantInput}>
                <input
                  type="text"
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="Add items to your grocery list..."
                  className={styles.assistantInputField}
                  disabled={isLoading}
                />
                <button type="submit" disabled={isLoading || !command.trim()} className={styles.sendButton}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </button>
              </form>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

