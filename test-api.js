// Simple test script to verify the API endpoints
const testAPI = async () => {
  try {
    console.log('Testing Players API...')
    const playersResponse = await fetch('http://localhost:3000/api/players')
    const playersData = await playersResponse.json()
    
    console.log(`Players API returned ${playersData.players?.length || 0} players`)
    
    // Check for specific players
    const ceedeeLamb = playersData.players?.find(p => 
      p.full_name?.toLowerCase().includes('ceedee') || 
      p.full_name?.toLowerCase().includes('lamb')
    )
    console.log('CeeDee Lamb found:', ceedeeLamb ? 'YES' : 'NO')
    if (ceedeeLamb) {
      console.log('CeeDee Lamb details:', {
        name: ceedeeLamb.full_name,
        position: ceedeeLamb.position,
        team: ceedeeLamb.team,
        status: ceedeeLamb.status
      })
    }
    
    const jasonWitten = playersData.players?.find(p => 
      p.full_name?.toLowerCase().includes('jason') && 
      p.full_name?.toLowerCase().includes('witten')
    )
    console.log('Jason Witten found:', jasonWitten ? 'YES' : 'NO')
    if (jasonWitten) {
      console.log('Jason Witten details:', {
        name: jasonWitten.full_name,
        position: jasonWitten.position,
        team: jasonWitten.team,
        status: jasonWitten.status
      })
    }
    
    // Test search functionality
    console.log('\nTesting search for "CeeDee"...')
    const searchResponse = await fetch('http://localhost:3000/api/players?search=CeeDee')
    const searchData = await searchResponse.json()
    console.log(`Search returned ${searchData.players?.length || 0} players`)
    
    if (searchData.players?.length > 0) {
      console.log('Search results:', searchData.players.map(p => ({
        name: p.full_name,
        position: p.position,
        team: p.team
      })))
    }
    
  } catch (error) {
    console.error('Test failed:', error)
  }
}

// Run the test
testAPI()

