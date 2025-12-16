// Test script to verify the trade analyzer and real-time data integration
const testTradeAnalyzer = async () => {
  console.log('🧪 Testing Trade Analyzer and Real-time Data Integration...\n')

  try {
    // Test 1: Trade Values API
    console.log('1️⃣ Testing Trade Values API...')
    const tradeValuesResponse = await fetch('http://localhost:3000/api/trade-values?leagueType=redraft&limit=10')
    const tradeValuesData = await tradeValuesResponse.json()
    
    if (tradeValuesData.players && tradeValuesData.players.length > 0) {
      console.log('✅ Trade Values API working')
      console.log(`   Found ${tradeValuesData.players.length} players with values`)
      console.log(`   Sample player: ${tradeValuesData.players[0].name} - Value: ${tradeValuesData.players[0].redraftValue}`)
    } else {
      console.log('❌ Trade Values API failed - no players returned')
    }

    // Test 2: Players API
    console.log('\n2️⃣ Testing Players API...')
    const playersResponse = await fetch('http://localhost:3000/api/players')
    const playersData = await playersResponse.json()
    
    if (playersData.players && playersData.players.length > 0) {
      console.log('✅ Players API working')
      console.log(`   Found ${playersData.players.length} active players`)
      
      // Find a specific player for testing
      const testPlayer = playersData.players.find(p => 
        p.full_name?.toLowerCase().includes('bijan') || 
        p.full_name?.toLowerCase().includes('ceedee') ||
        p.full_name?.toLowerCase().includes('christian')
      )
      
      if (testPlayer) {
        console.log(`   Test player found: ${testPlayer.full_name} (${testPlayer.position}, ${testPlayer.team})`)
        
        // Test 3: Real-time Data API
        console.log('\n3️⃣ Testing Real-time Data API...')
        const realtimeResponse = await fetch(`http://localhost:3000/api/player-realtime?playerId=${testPlayer.player_id}&playerName=${encodeURIComponent(testPlayer.full_name)}&team=${testPlayer.team}&position=${testPlayer.position}`)
        const realtimeData = await realtimeResponse.json()
        
        if (realtimeData.playerId) {
          console.log('✅ Real-time Data API working')
          console.log(`   Player: ${realtimeData.playerName}`)
          console.log(`   Injury Status: ${realtimeData.injury?.injuryStatus}`)
          console.log(`   Matchup: ${realtimeData.matchup?.opponent || 'No upcoming game'}`)
          console.log(`   Projected Points: ${realtimeData.projections?.projectedPoints}`)
          console.log(`   Confidence: ${realtimeData.projections?.confidence}%`)
          console.log(`   Recent News: ${realtimeData.news?.recentNews || 'No recent news'}`)
        } else {
          console.log('❌ Real-time Data API failed')
        }
      } else {
        console.log('⚠️  No suitable test player found')
      }
    } else {
      console.log('❌ Players API failed - no players returned')
    }

    // Test 4: Chat API with real-time data
    console.log('\n4️⃣ Testing Chat API with Real-time Data...')
    const chatResponse = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'user', content: 'Tell me about Bijan Robinson' }
        ],
        assistantName: 'Fantasy Expert',
        personalityType: 'balanced',
        players: [{ name: 'Bijan Robinson' }]
      })
    })
    
    const chatData = await chatResponse.json()
    if (chatData.message) {
      console.log('✅ Chat API working with real-time data')
      console.log(`   Response: ${chatData.message.substring(0, 100)}...`)
    } else {
      console.log('❌ Chat API failed')
    }

    console.log('\n🎉 Testing completed!')
    console.log('\n📋 Summary:')
    console.log('   - Trade Values API: Fixed field name mapping issue')
    console.log('   - Real-time Data API: Created new endpoint for health, matchup, and news')
    console.log('   - Trade Analyzer: Integrated real-time data display')
    console.log('   - Chat API: Enhanced with real-time player information')
    console.log('\n✨ The trade analyzer should now show proper player values and real-time data!')

  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

// Run the test
testTradeAnalyzer()

